import "dotenv/config";

function nowMs() {
  return Number(process.hrtime.bigint() / 1000000n);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function percentile(sorted, p) {
  if (sorted.length === 0) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

async function timedFetch(url, init = {}) {
  const start = nowMs();
  try {
    const res = await fetch(url, { redirect: "manual", ...init });
    const latencyMs = nowMs() - start;
    return { ok: res.ok, status: res.status, latencyMs };
  } catch (e) {
    return { ok: false, status: 0, latencyMs: nowMs() - start, error: e?.message ?? String(e) };
  }
}

async function worker(urls, endAtMs, results) {
  while (nowMs() < endAtMs) {
    for (const url of urls) {
      if (nowMs() >= endAtMs) break;
      const r = await timedFetch(url);
      results.push({ url, ...r });
    }
  }
}

function summarize(name, rows) {
  const latencies = rows.filter((r) => typeof r.latencyMs === "number").map((r) => r.latencyMs).sort((a, b) => a - b);
  const total = rows.length;
  const okCount = rows.filter((r) => r.ok).length;
  const errCount = total - okCount;

  const p50 = percentile(latencies, 50);
  const p95 = percentile(latencies, 95);
  const p99 = percentile(latencies, 99);

  const avg = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null;

  return {
    name,
    total,
    okCount,
    errCount,
    okRate: total ? (okCount / total) * 100 : 0,
    avg,
    p50,
    p95,
    p99,
  };
}

function printSummary(s) {
  const fmt = (v) => (v == null ? "-" : `${v}ms`);
  process.stdout.write(`\n== ${s.name} ==\n`);
  process.stdout.write(`requests=${s.total} ok=${s.okCount} errors=${s.errCount} ok_rate=${s.okRate.toFixed(2)}%\n`);
  process.stdout.write(`avg=${fmt(s.avg)} p50=${fmt(s.p50)} p95=${fmt(s.p95)} p99=${fmt(s.p99)}\n`);
}

function suggestions(s) {
  const out = [];
  if (s.okRate < 99) {
    out.push("Error rate is high. Check server logs, timeouts, and upstream dependencies.");
    out.push("If errors spike under concurrency, verify DB connection pooling and add caching for hot endpoints.");
  }
  if (s.p95 != null && s.p95 > 500) {
    out.push("p95 latency is high. Make hot pages static/ISR, cache API responses, and avoid DB reads on every request.");
  }
  if (s.p99 != null && s.p99 > 1500) {
    out.push("p99 latency is very high. Investigate tail latency: cold starts, slow DB queries, external calls.");
  }
  out.push("For 10M users: serve landing/docs via ISR/static, protect DB with caching, and keep auth/DB calls off the critical path.");
  return out;
}

async function main() {
  const base = (process.env.STRESS_BASE_URLS ?? "https://www.skinvaults.online").split(",").map((s) => s.trim()).filter(Boolean);
  const routes = (process.env.STRESS_ROUTES ?? "/,/pricing,/login,/api/health").split(",").map((s) => s.trim()).filter(Boolean);

  const durationSec = Number(process.env.STRESS_DURATION_SEC ?? 30);
  const concurrency = Number(process.env.STRESS_CONCURRENCY ?? 25);
  const rampSec = Number(process.env.STRESS_RAMP_SEC ?? 3);

  const urls = [];
  for (const b of base) {
    for (const r of routes) {
      urls.push(new URL(r, b).toString());
    }
  }

  process.stdout.write("Starting stress test\n");
  process.stdout.write(`base_urls=${base.join(",")}\n`);
  process.stdout.write(`routes=${routes.join(",")}\n`);
  process.stdout.write(`concurrency=${concurrency} duration=${durationSec}s ramp=${rampSec}s\n`);

  const endAtMs = nowMs() + durationSec * 1000;
  const results = [];

  const workers = [];
  for (let i = 0; i < concurrency; i++) {
    const delay = rampSec > 0 ? Math.floor((i / concurrency) * rampSec * 1000) : 0;
    workers.push(
      (async () => {
        if (delay) await sleep(delay);
        await worker(urls, endAtMs, results);
      })()
    );
  }

  await Promise.all(workers);

  const byUrl = new Map();
  for (const r of results) {
    const arr = byUrl.get(r.url) ?? [];
    arr.push(r);
    byUrl.set(r.url, arr);
  }

  const overall = summarize("OVERALL", results);
  printSummary(overall);
  for (const line of suggestions(overall)) {
    process.stdout.write(`- ${line}\n`);
  }

  for (const [url, rows] of byUrl.entries()) {
    const s = summarize(url, rows);
    printSummary(s);
  }
}

main().catch((e) => {
  process.stderr.write(`Fatal: ${e?.stack ?? e}\n`);
  process.exit(1);
});
