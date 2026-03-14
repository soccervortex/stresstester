import WebhookAlerts from "@/components/WebhookAlerts";
import HistoricalArchive from "@/components/HistoricalArchive";
import TeamManagement from "@/components/TeamManagement";
import ApiKeyManagement from "@/components/ApiKeyManagement";
import TwoFactorSetup from "@/components/TwoFactorSetup";
import StressTestConfig from "@/components/StressTestConfig";
import { auth, OWNER_EMAIL } from "@/lib/auth";
import { getMongoDb } from "@/lib/mongodb";
import { formatDiagnosticsForConsole, runDiagnostics } from "@/lib/diagnostics";
import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "./SignOutButton";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (process.env.DEBUG_DIAGNOSTICS === "1") {
    const g = globalThis as typeof globalThis & { __dashboardDiagnosticsRan?: boolean };
    if (!g.__dashboardDiagnosticsRan) {
      g.__dashboardDiagnosticsRan = true;
      const report = await runDiagnostics();
      console.log(formatDiagnosticsForConsole(report));
    }
  }

  const session = await auth();

  // 1. Authentication Guard
  if (!session?.user?.id) {
    redirect("/login?next=/dashboard");
  }

  // 2. Database Fetching
  const db = await getMongoDb();
  const normalizedEmail = session.user.email?.trim().toLowerCase();

  let user: { plan?: string; email?: string } | null = null;
  if (normalizedEmail) {
    user = await db.collection("users").findOne<{ plan?: string; email?: string }>({
      email: normalizedEmail,
    });
  }

  const isOwner = session.user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase();
  const plan = isOwner ? "enterprise" : (user?.plan ?? "free");

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* Header Section */}
        <div className="flex items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Console</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Session: <span className="text-zinc-200">{session.user.email}</span>
            </p>
          </div>
          <div className="flex gap-3">
            <TwoFactorSetup />
            <Link
              href="/dashboard/monitor"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              Live Monitor
            </Link>
            <Link
              href="/pricing"
              className="rounded-xl border border-[#00ff99]/30 bg-[#00ff99]/10 px-4 py-2 text-sm font-medium text-[#00ff99] hover:bg-[#00ff99]/15 transition-colors"
            >
              Upgrade ({plan})
            </Link>
          </div>
        </div>

        <div className="space-y-10">
          {/* Stress Test Configuration */}
          <section>
            <StressTestConfig />
          </section>

          {/* API Key Management */}
          <section>
            <ApiKeyManagement />
          </section>

          {/* Organization & Team Management */}
          <section>
            <TeamManagement />
          </section>

          {/* Execution History */}
          <section>
            <HistoricalArchive />
          </section>

          {/* Connectivity & Webhooks */}
          <section>
            <WebhookAlerts />
          </section>
        </div>

        {/* Footer Actions */}
        <div className="mt-16 flex items-center justify-between border-t border-zinc-900 pt-8">
          <SignOutButton />
          <p className="text-xs text-zinc-500 italic">
            SkinVaults Infrastructure v1.0.4
          </p>
        </div>
      </div>
    </div>
  );
}