import Link from "next/link";

export const runtime = "nodejs";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string; error?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const next = sp?.next ?? "/dashboard";
  const error = sp?.error;

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto flex max-w-md flex-col px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Neon-secure access to your vault.
        </p>

        {error ? (
          <div className="mt-6 rounded-2xl border border-red-900/40 bg-red-950/40 p-4 text-sm text-red-200">
            {error === "CredentialsSignin" ? "Invalid email or password." : `Sign in failed: ${error}`}
          </div>
        ) : null}

        <form
          className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-950 p-6"
          action="/api/auth/callback/credentials"
          method="post"
        >
          <input type="hidden" name="callbackUrl" value={next} />

          <label className="block text-sm text-zinc-300">Email</label>
          <input
            className="mt-2 w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00ff99]"
            name="email"
            type="email"
            required
          />

          <label className="mt-4 block text-sm text-zinc-300">Password</label>
          <input
            className="mt-2 w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00ff99]"
            name="password"
            type="password"
            required
          />

          <button
            type="submit"
            className="mt-6 w-full rounded-xl bg-[#00ff99] px-4 py-2 text-sm font-semibold text-black hover:bg-[#00ff99]/90"
          >
            Sign in
          </button>
        </form>

        <div className="mt-6 text-sm text-zinc-400">
          No account?{" "}
          <Link href="/signup" className="text-[#00ff99] hover:underline">
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
