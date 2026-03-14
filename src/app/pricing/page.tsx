import Link from "next/link";

export const runtime = "nodejs";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">Pricing</h1>
            <p className="mt-3 max-w-2xl text-sm text-zinc-400">
              Pick a tier and launch Checkout. Neon-fast, stress-test-ready.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/"
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-900"
            >
              Home
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-[#00ff99]/30 bg-[#00ff99]/10 px-4 py-2 text-sm font-medium text-[#00ff99] hover:bg-[#00ff99]/15"
            >
              Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-zinc-800 bg-zinc-950 p-8">
          <div className="text-lg font-semibold">Pricing is temporarily disabled</div>
          <div className="mt-2 text-sm text-zinc-400">
            Checkout and subscription management are turned off for now.
          </div>
        </div>
      </div>
    </div>
  );
}
