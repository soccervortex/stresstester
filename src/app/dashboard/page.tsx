import { auth } from "@/lib/auth";
import { getMongoDb } from "@/lib/mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "./SignOutButton";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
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

  const plan = user?.plan ?? "free";

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* Header Section */}
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Signed in as <span className="text-zinc-200">{session.user.email}</span>
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/dashboard/monitor"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              Live Monitor (check)
            </Link>
            <Link
              href="/pricing"
              className="rounded-xl border border-[#00ff99]/30 bg-[#00ff99]/10 px-4 py-2 text-sm font-medium text-[#00ff99] hover:bg-[#00ff99]/15 transition-colors"
            >
              Upgrade
            </Link>
          </div>
        </div>

        {/* Plan Details Card */}
        <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
          <div className="text-sm text-zinc-400">Current plan</div>
          <div className="mt-2 text-2xl font-semibold text-[#00ff99]">
            {plan.toUpperCase()}
          </div>
          <div className="mt-4 text-sm text-zinc-400">
            Manage your subscription and testing limits from the Pricing page.
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-8 flex items-center justify-between border-t border-zinc-900 pt-8">
          <SignOutButton />
          <p className="text-xs text-zinc-500 italic">
            Stress Tester v1.0.4
          </p>
        </div>
      </div>
    </div>
  );
}