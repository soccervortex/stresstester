import Link from "next/link";

export const revalidate = 60;

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div
        className="pointer-events-none fixed inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(900px circle at 12% 15%, rgba(0,255,153,0.22), transparent 45%), radial-gradient(800px circle at 85% 25%, rgba(0,255,153,0.12), transparent 48%), radial-gradient(700px circle at 50% 90%, rgba(0,255,153,0.08), transparent 55%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-6 py-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl border border-[#00ff99]/20 bg-[#00ff99]/10" />
            <div>
              <div className="text-xs font-semibold tracking-[0.28em] text-[#00ff99]">
                SKINVAULTS
              </div>
              <div className="text-xs text-zinc-500">Auth • MongoDB • Stress test</div>
            </div>
          </div>

          <nav className="hidden items-center gap-2 sm:flex">
            <div className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-black px-4 py-2 text-xs font-semibold text-zinc-500">
              Pricing disabled
            </div>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-black px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
            >
              Sign up
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-black px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl border border-[#00ff99]/30 bg-[#00ff99]/10 px-4 py-2 text-sm font-semibold text-[#00ff99] hover:bg-[#00ff99]/15"
            >
              Dashboard
            </Link>
          </nav>
        </header>

        <main className="mt-14">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00ff99]/20 bg-[#00ff99]/10 px-4 py-2 text-xs font-semibold text-[#00ff99]">
                Built for high concurrency
              </div>

              <h1 className="mt-6 text-5xl font-semibold tracking-tight md:text-6xl">
                A modern platform
                <span className="block text-zinc-300">designed to survive stress.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400">
                Next.js App Router, Credentials auth with MongoDB, and tooling that makes it easy to validate uptime,
                latency, and behavior under load.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center rounded-xl bg-[#00ff99] px-6 py-3 text-sm font-semibold text-black hover:bg-[#00ff99]/90"
                >
                  Create account
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-xl border border-[#00ff99]/30 bg-[#00ff99]/10 px-6 py-3 text-sm font-semibold text-[#00ff99] hover:bg-[#00ff99]/15"
                >
                  Open dashboard
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-black px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-900"
                >
                  Sign in
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="text-sm font-semibold">ISR landing</div>
                  <div className="mt-1 text-sm text-zinc-400">Stable performance under spikes.</div>
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="text-sm font-semibold">MongoDB auth</div>
                  <div className="mt-1 text-sm text-zinc-400">Simple, auditable credentials flow.</div>
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="text-sm font-semibold">Health checks</div>
                  <div className="mt-1 text-sm text-zinc-400">DB ping via `/api/health`.</div>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-8">
              <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                  background:
                    "radial-gradient(700px circle at 20% 20%, rgba(0,255,153,0.24), transparent 45%), radial-gradient(650px circle at 85% 40%, rgba(0,255,153,0.12), transparent 55%)",
                }}
              />

              <div className="relative">
                <div className="text-sm font-semibold">Stress test quickstart</div>
                <div className="mt-2 text-sm text-zinc-400">
                  Point the script at any site you want to test.
                </div>

                <div className="mt-5 rounded-2xl border border-zinc-800 bg-black/40 p-4">
                  <div className="text-xs font-semibold tracking-[0.2em] text-zinc-500">EXAMPLE</div>
                  <pre className="mt-3 overflow-x-auto text-xs leading-relaxed text-zinc-200">
                    <code>
                      STRESS_BASE_URLS=https://example.com\nSTRESS_ROUTES=/,/login,/api/health\nSTRESS_CONCURRENCY=50\nSTRESS_DURATION_SEC=30\n\nnpm run stress
                    </code>
                  </pre>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-zinc-800 bg-black/40 p-4">
                    <div className="text-sm font-semibold">Actionable output</div>
                    <div className="mt-1 text-sm text-zinc-400">p50/p95/p99 + error rates.</div>
                  </div>
                  <div className="rounded-2xl border border-zinc-800 bg-black/40 p-4">
                    <div className="text-sm font-semibold">Monitoring script</div>
                    <div className="mt-1 text-sm text-zinc-400">`node scripts/check.mjs`</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        <footer className="mt-14 border-t border-zinc-900 pt-8 text-xs text-zinc-600">
          © {new Date().getFullYear()} SkinVaults. Pricing is currently disabled.
        </footer>
      </div>
    </div>
  );
}
