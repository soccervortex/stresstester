import "dotenv/config";

const DEFAULT_ROUTES = ["/", "/pricing", "/login", "/dashboard"]; // dashboard requires auth

function nowMs() {
  return Number(process.hrtime.bigint() / 1000000n);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseSetCookie(setCookieHeader) {
  if (!setCookieHeader) return [];
  if (Array.isArray(setCookieHeader)) return setCookieHeader;
  // Node fetch combines multiple Set-Cookie headers into a single string in some environments.
  // Split on comma only when it looks like a new cookie starts.
  return String(setCookieHeader).split(/,(?=[^;]+=[^;]+)/g);
}

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  addFromSetCookie(setCookieHeaders) {
    for (const sc of parseSetCookie(setCookieHeaders)) {
      const [pair] = sc.split(";");
      const idx = pair.indexOf("=");
      if (idx === -1) continue;
      const name = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      if (!name) continue;
      this.cookies.set(name, value);
    }
  }

  header() {
    if (this.cookies.size === 0) return "";
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }
}

async function timedFetch(url, init = {}) {
  const start = nowMs();
  let res;
  try {
    res = await fetch(url, init);
  } catch (err) {
    return {
      ok: false,
      status: 0,
      latencyMs: nowMs() - start,
      error: err?.message ?? String(err),
    };
  }
  const latencyMs = nowMs() - start;
  return { ok: res.ok, status: res.status, latencyMs, res };
}

async function checkHttp(baseUrl, routes) {
  const out = [];
  for (const route of routes) {
    const url = new URL(route, baseUrl).toString();
    const r = await timedFetch(url, { redirect: "manual" });
    out.push({ route, ...r, url });
  }
  return out;
}

async function loginWithCredentials(baseUrl, email, password) {
  const jar = new CookieJar();

  const csrfUrl = new URL("/api/auth/csrf", baseUrl).toString();
  const csrfResp = await timedFetch(csrfUrl, { redirect: "manual" });
  if (!csrfResp.res?.ok) {
    return { ok: false, error: `CSRF fetch failed (${csrfResp.status})` };
  }

  jar.addFromSetCookie(csrfResp.res.headers.get("set-cookie"));
  const csrfJson = await csrfResp.res.json().catch(() => null);
  const csrfToken = csrfJson?.csrfToken;
  if (!csrfToken) {
    return { ok: false, error: "Missing csrfToken" };
  }

  const callbackUrl = new URL("/dashboard", baseUrl).toString();
  const form = new URLSearchParams();
  form.set("csrfToken", csrfToken);
  form.set("email", email);
  form.set("password", password);
  form.set("callbackUrl", callbackUrl);

  const cbUrl = new URL("/api/auth/callback/credentials", baseUrl).toString();
  const loginResp = await timedFetch(cbUrl, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      cookie: jar.header(),
    },
    body: form.toString(),
  });

  if (!loginResp.res) {
    return { ok: false, error: loginResp.error ?? "Login failed" };
  }

  jar.addFromSetCookie(loginResp.res.headers.get("set-cookie"));

  // NextAuth typically redirects on success.
  const okRedirect = loginResp.status === 302 || loginResp.status === 303;
  if (!okRedirect) {
    const text = await loginResp.res.text().catch(() => "");
    return { ok: false, error: `Login not redirected (${loginResp.status}) ${text.slice(0, 120)}` };
  }

  // Verify dashboard is accessible with cookies
  const dashUrl = new URL("/dashboard", baseUrl).toString();
  const dashResp = await timedFetch(dashUrl, {
    redirect: "manual",
    headers: {
      cookie: jar.header(),
    },
  });

  const dashOk = dashResp.status === 200;
  return {
    ok: dashOk,
    status: dashResp.status,
    latencyMs: dashResp.latencyMs,
    error: dashOk ? undefined : `Dashboard check failed (${dashResp.status})`,
  };
}

async function mongoPing(baseUrl) {
  const url = new URL("/api/health", baseUrl).toString();
  const r = await timedFetch(url, { redirect: "manual" });
  if (!r.res) {
    return { ok: false, latencyMs: r.latencyMs, error: r.error ?? "Health check failed" };
  }
  if (!r.res.ok) {
    const j = await r.res.json().catch(() => null);
    return { ok: false, latencyMs: r.latencyMs, error: j?.error ?? `Health status ${r.status}` };
  }
  return { ok: true, latencyMs: r.latencyMs };
}

function fmt(ms) {
  if (ms == null) return "-";
  return `${ms}ms`;
}

function printBlock(title, lines) {
  process.stdout.write(`\n== ${title} ==\n`);
  for (const line of lines) process.stdout.write(`${line}\n`);
}

async function main() {
  const baseUrls = (process.env.CHECK_BASE_URLS ?? "http://localhost:3000,https://benchmark.skinvaults.online")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const routes = (process.env.CHECK_ROUTES ?? DEFAULT_ROUTES.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const intervalMs = Number(process.env.CHECK_INTERVAL_MS ?? 5000);

  const email = process.env.CHECK_EMAIL;
  const password = process.env.CHECK_PASSWORD;

  // loop
  for (;;) {
    const started = new Date();
    printBlock("TIME", [started.toISOString()]);

    for (const baseUrl of baseUrls) {
      const http = await checkHttp(baseUrl, routes.filter((r) => r !== "/dashboard"));
      const lines = http.map((r) => {
        const tag = r.ok ? "OK" : "BAD";
        return `${tag} ${baseUrl}${r.route} status=${r.status} latency=${fmt(r.latencyMs)}`;
      });
      printBlock(`HTTP (${baseUrl})`, lines);

      if (email && password) {
        const login = await loginWithCredentials(baseUrl, email, password);
        const l = login.ok
          ? `OK login+dashboard status=${login.status} latency=${fmt(login.latencyMs)}`
          : `BAD login error=${login.error}`;
        printBlock(`AUTH (${baseUrl})`, [l]);
      } else {
        printBlock(`AUTH (${baseUrl})`, ["SKIP set CHECK_EMAIL and CHECK_PASSWORD"]);
      }
    }

    const primaryBase = baseUrls[0];
    if (primaryBase) {
      const mp = await mongoPing(primaryBase);
      const mongoLine = mp.ok
        ? `OK ping latency=${fmt(mp.latencyMs)}`
        : `BAD ping latency=${fmt(mp.latencyMs)} error=${mp.error}`;
      printBlock("MONGO", [mongoLine]);
    } else {
      printBlock("MONGO", ["SKIP no CHECK_BASE_URLS configured"]);
    }

    await sleep(intervalMs);
  }
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err?.stack ?? err}\n`);
  process.exit(1);
});
