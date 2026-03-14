import { NextResponse } from "next/server";
import { formatDiagnosticsForConsole, runDiagnostics } from "@/lib/diagnostics";
import { getMongoDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const runTest = url.searchParams.get("runTest") === "1";
  const targetUrl = (url.searchParams.get("url") ?? "https://www.skinvaults.online").trim();
  const method = (url.searchParams.get("method") ?? "GET").toUpperCase();
  const engine = (url.searchParams.get("engine") ?? "k6") === "internal" ? "internal" : "k6";

  const vusRaw = Number(url.searchParams.get("vus") ?? "1");
  const durationRaw = Number(url.searchParams.get("durationSec") ?? "5");
  const vus = Number.isFinite(vusRaw) ? Math.max(1, Math.min(50, Math.floor(vusRaw))) : 1;
  const durationSec = Number.isFinite(durationRaw) ? Math.max(1, Math.min(60, Math.floor(durationRaw))) : 5;

  const cookie = req.headers.get("cookie");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? "http";
  const origin = host ? `${proto}://${host}` : undefined;

  const report = await runDiagnostics({ origin, cookie });

  if (runTest && origin) {
    const dashboardCategory = report.categories.find((c) => c.name === "Dashboard APIs");
    if (dashboardCategory) {
      const idx = dashboardCategory.checks.findIndex((c) => c.name === "POST /api/tests/start");
      try {
        const res = await fetch(`${origin}/api/tests/start`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(cookie ? { cookie } : {}),
          },
          cache: "no-store",
          body: JSON.stringify({
            url: targetUrl,
            method,
            headers: "{}",
            engine,
            loadProfile: { concurrency: vus, durationSec },
            regions: ["us-east"],
          }),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          const next = {
            name: "POST /api/tests/start",
            status: "fail" as const,
            details: `HTTP ${res.status}`,
            error: text ? text.slice(0, 400) : undefined,
          };
          if (idx >= 0) dashboardCategory.checks[idx] = next;
          else dashboardCategory.checks.push(next);
        } else {
          const json = (await res.json().catch(() => ({}))) as { testId?: string };
          const testId = typeof json.testId === "string" ? json.testId : undefined;

          // Wait a moment so the engine can emit at least one metrics snapshot.
          await new Promise((r) => setTimeout(r, 2200));

          let snapshot: unknown = undefined;
          if (testId) {
            try {
              const db = await getMongoDb();
              const doc = await db.collection("stress_tests").findOne({ _id: new ObjectId(testId) });
              if (doc) {
                snapshot = {
                  _id: String(doc._id),
                  status: doc.status,
                  url: doc.url,
                  lastMetrics: doc.lastMetrics,
                  results: doc.results,
                  error: doc.error,
                  startedAt: doc.startedAt,
                  completedAt: doc.completedAt,
                };
              }
            } catch {
              // ignore
            }
          }

          const next = {
            name: "POST /api/tests/start",
            status: "pass" as const,
            details: testId ? `Started: ${testId}` : "Started",
            snapshot,
          };
          if (idx >= 0) dashboardCategory.checks[idx] = next;
          else dashboardCategory.checks.push(next);
        }
      } catch (e: unknown) {
        const next = {
          name: "POST /api/tests/start",
          status: "fail" as const,
          error: e instanceof Error ? e.message : "Failed to start test",
        };
        if (idx >= 0) dashboardCategory.checks[idx] = next;
        else dashboardCategory.checks.push(next);
      }

      report.ok = report.categories.every((c) => c.checks.every((x) => x.status !== "fail"));
    }
  }

  console.log(formatDiagnosticsForConsole(report));
  return NextResponse.json(report, { status: report.ok ? 200 : 503 });
}
