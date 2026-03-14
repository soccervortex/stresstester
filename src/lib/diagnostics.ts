import { execFile } from "child_process";
import { promisify } from "util";
import { getMongoDb } from "@/lib/mongodb";
import { getSocketServer } from "@/lib/socket";
import { auth } from "@/lib/auth";

const execFileAsync = promisify(execFile);

export type DiagnosticStatus = "pass" | "fail" | "warn";

export type DiagnosticCheck = {
  name: string;
  status: DiagnosticStatus;
  details?: string;
  error?: string;
};

export type DiagnosticCategory = {
  name: string;
  checks: DiagnosticCheck[];
};

export type DiagnosticReport = {
  ok: boolean;
  createdAt: string;
  categories: DiagnosticCategory[];
};

export type DiagnosticsContext = {
  origin?: string;
  cookie?: string | null;
};

function toErrorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return typeof e === "string" ? e : JSON.stringify(e);
}

async function checkMongo(): Promise<DiagnosticCheck> {
  try {
    const db = await getMongoDb();
    await db.command({ ping: 1 });
    return { name: "MongoDB ping", status: "pass" };
  } catch (e: unknown) {
    return { name: "MongoDB ping", status: "fail", error: toErrorMessage(e) };
  }
}

async function checkK6(): Promise<DiagnosticCheck> {
  try {
    const { stdout } = await execFileAsync("k6", ["version"], {
      windowsHide: true,
      timeout: 5000,
    });
    const version = String(stdout ?? "").trim();
    return {
      name: "k6 availability",
      status: version ? "pass" : "warn",
      details: version || "k6 returned no version output",
    };
  } catch (e: unknown) {
    return {
      name: "k6 availability",
      status: "fail",
      error: toErrorMessage(e),
    };
  }
}

function checkSocketIo(): DiagnosticCheck {
  const io = getSocketServer();
  if (!io) {
    return {
      name: "Socket.IO server instance",
      status: "warn",
      details: "Not initialized yet. Open /api/socket or the Live Monitor to attach Socket.IO.",
    };
  }

  const engine = (io as unknown as { engine?: unknown }).engine;
  return {
    name: "Socket.IO server instance",
    status: engine ? "pass" : "warn",
    details: engine ? "Initialized" : "Initialized but engine not detected",
  };
}

function checkEnv(): DiagnosticCategory {
  const checks: DiagnosticCheck[] = [];

  const mongoUri = process.env.MONGODB_URI;
  checks.push({
    name: "MONGODB_URI",
    status: mongoUri ? "pass" : "fail",
    details: mongoUri ? "Set" : "Missing",
  });

  const nextAuthSecret = process.env.NEXTAUTH_SECRET;
  checks.push({
    name: "NEXTAUTH_SECRET",
    status: nextAuthSecret ? "pass" : "warn",
    details: nextAuthSecret ? "Set" : "Missing (dev-only is OK, prod should set this)",
  });

  return { name: "Environment", checks };
}

async function checkAuthSession(): Promise<DiagnosticCheck> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        name: "Session",
        status: "fail",
        details: "No authenticated user session",
      };
    }
    return {
      name: "Session",
      status: "pass",
      details: session.user.email ? `User: ${session.user.email}` : `UserId: ${session.user.id}`,
    };
  } catch (e: unknown) {
    return { name: "Session", status: "fail", error: toErrorMessage(e) };
  }
}

async function checkApiGet(path: string, ctx?: DiagnosticsContext): Promise<DiagnosticCheck> {
  if (!ctx?.origin) {
    return {
      name: `GET ${path}`,
      status: "warn",
      details: "Skipped (missing origin)",
    };
  }

  try {
    const res = await fetch(`${ctx.origin}${path}`, {
      method: "GET",
      headers: ctx.cookie ? { cookie: ctx.cookie } : undefined,
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        name: `GET ${path}`,
        status: "fail",
        details: `HTTP ${res.status}`,
        error: text ? text.slice(0, 400) : undefined,
      };
    }

    return {
      name: `GET ${path}`,
      status: "pass",
      details: `HTTP ${res.status}`,
    };
  } catch (e: unknown) {
    return {
      name: `GET ${path}`,
      status: "fail",
      error: toErrorMessage(e),
    };
  }
}

export async function runDiagnostics(ctx?: DiagnosticsContext): Promise<DiagnosticReport> {
  const categories: DiagnosticCategory[] = [];

  categories.push(checkEnv());

  categories.push({
    name: "Auth",
    checks: [await checkAuthSession()],
  });

  categories.push({
    name: "Database",
    checks: [await checkMongo()],
  });

  categories.push({
    name: "Load Engine",
    checks: [await checkK6()],
  });

  categories.push({
    name: "Realtime",
    checks: [checkSocketIo()],
  });

  categories.push({
    name: "Dashboard APIs",
    checks: [
      await checkApiGet("/api/health", ctx),
      await checkApiGet("/api/keys", ctx),
      await checkApiGet("/api/teams", ctx),
      await checkApiGet("/api/tests/history", ctx),
      {
        name: "POST /api/tests/start",
        status: "warn",
        details: "Not executed by diagnostics to avoid starting a load test",
      },
    ],
  });

  const ok = categories.every((c) => c.checks.every((x) => x.status !== "fail"));

  return {
    ok,
    createdAt: new Date().toISOString(),
    categories,
  };
}

export function formatDiagnosticsForConsole(report: DiagnosticReport): string {
  const lines: string[] = [];
  const header = `\n=== Dashboard Systems Diagnostics (${report.ok ? "OK" : "NOT OK"}) @ ${report.createdAt} ===`;
  lines.push(header);

  for (const category of report.categories) {
    lines.push(`\n[${category.name}]`);
    for (const check of category.checks) {
      const badge = check.status.toUpperCase().padEnd(4);
      const details = check.details ? ` - ${check.details}` : "";
      const error = check.error ? ` - ERROR: ${check.error}` : "";
      lines.push(`  ${badge} ${check.name}${details}${error}`);
    }
  }

  lines.push("\n=== End Diagnostics ===\n");
  return lines.join("\n");
}
