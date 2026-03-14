import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import LiveMonitor from "@/components/LiveMonitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function MonitorPage({
  searchParams,
}: {
  searchParams: Promise<{ testId?: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?next=/dashboard/monitor");
  }

  const { testId } = await searchParams;

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Live Monitor</h1>
            <p className="mt-2 text-sm text-zinc-400">
              {testId ? (
                <>
                  Streaming metrics for test <span className="text-zinc-200 font-mono">{testId}</span>
                </>
              ) : (
                "Provide a testId in the URL to view a live run."
              )}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            Back to Console
          </Link>
        </div>

        {testId ? (
          <LiveMonitor testId={testId} />
        ) : (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 text-sm text-zinc-400">
            Example: <span className="text-zinc-200 font-mono">/dashboard/monitor?testId=YOUR_TEST_ID</span>
          </div>
        )}
      </div>
    </div>
  );
}
