"use client";

import Link from "next/link";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto flex max-w-md flex-col px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Create account</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Register a test user for monitoring and real logins.
        </p>

        <form
          className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-950 p-6"
          action="/api/auth/register"
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            fetch("/api/auth/register", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: fd.get("email"),
                password: fd.get("password"),
                name: fd.get("name"),
              }),
            }).then(async (r) => {
              if (r.ok) {
                window.location.href = "/login";
              } else {
                const j = await r.json().catch(() => ({}));
                alert(j.error ?? "Registration failed");
              }
            });
          }}
        >
          <label className="block text-sm text-zinc-300">Name</label>
          <input
            className="mt-2 w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00ff99]"
            name="name"
            type="text"
          />

          <label className="mt-4 block text-sm text-zinc-300">Email</label>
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
            Create account
          </button>
        </form>

        <div className="mt-6 text-sm text-zinc-400">
          Already have one?{" "}
          <Link href="/login" className="text-[#00ff99] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
