import fs from "fs";
import os from "os";
import path from "path";
import { spawn } from "child_process";

import { ObjectId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";
import { getSocketServer } from "@/lib/socket";

export type K6Config = {
  url: string;
  method: string;
  headers: string;
  body?: string;
  vus: number;
  durationSec: number;
};

type K6Point = {
  type: "Point";
  metric: string;
  data: {
    time: string;
    value: number;
    tags?: Record<string, string>;
  };
};

function safeJsonParse(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch {
    return null;
  }
}

function normalizeHeaders(headersJson: string): Record<string, string> {
  const parsed = safeJsonParse(headersJson);
  if (!parsed || typeof parsed !== "object") return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

function createK6Script(cfg: K6Config): string {
  const headers = normalizeHeaders(cfg.headers);
  const method = (cfg.method || "GET").toUpperCase();
  const hasBody = method !== "GET" && typeof cfg.body === "string" && cfg.body.trim().length > 0;

  // Keep this script simple and dependency-free for k6.
  return `import http from "k6/http";
import { check } from "k6";

export const options = {
  vus: ${Math.max(1, Math.min(50000, Math.floor(cfg.vus)))},
  duration: "${Math.max(1, Math.floor(cfg.durationSec))}s",
};

const url = ${JSON.stringify(cfg.url)};
const method = ${JSON.stringify(method)};
const headers = ${JSON.stringify(headers)};
const body = ${hasBody ? JSON.stringify(cfg.body ?? "") : "null"};

export default function () {
  const params = { headers };
  const res = body === null ? http.request(method, url, null, params) : http.request(method, url, body, params);
  check(res, {
    "status is < 400": (r) => r.status < 400,
  });
}
`;
}

export async function runK6Test(testId: string, cfg: K6Config): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "stresstester-k6-"));
  const scriptPath = path.join(tmpDir, "script.js");
  const outJsonPath = path.join(tmpDir, "metrics.json");
  const summaryPath = path.join(tmpDir, "summary.json");

  fs.writeFileSync(scriptPath, createK6Script(cfg), "utf8");

  const k6Args = [
    "run",
    `--vus=${Math.max(1, Math.floor(cfg.vus))}`,
    `--duration=${Math.max(1, Math.floor(cfg.durationSec))}s`,
    `--out=json=${outJsonPath}`,
    `--summary-export=${summaryPath}`,
    scriptPath,
  ];

  const child = spawn("k6", k6Args, {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  const db = await getMongoDb();
  const startAt = Date.now();

  let stderr = "";
  child.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString("utf8");
  });

  // Tail the json output file and emit rolling stats.
  let lastSize = 0;
  let lastEmitAt = Date.now();
  let lastReqs = 0;
  let lastFails = 0;
  const latencyWindow: number[] = [];

  const tick = async () => {
    const now = Date.now();
    if (now - lastEmitAt < 1000) return;

    let buf = "";
    try {
      const stat = fs.existsSync(outJsonPath) ? fs.statSync(outJsonPath) : null;
      const size = stat?.size ?? 0;
      if (size > lastSize) {
        const fd = fs.openSync(outJsonPath, "r");
        const chunk = Buffer.alloc(size - lastSize);
        fs.readSync(fd, chunk, 0, size - lastSize, lastSize);
        fs.closeSync(fd);
        buf = chunk.toString("utf8");
        lastSize = size;
      }
    } catch {
      // ignore
    }

    if (buf) {
      const lines = buf.split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        const parsed = safeJsonParse(line);
        if (!parsed || typeof parsed !== "object") continue;
        const point = parsed as Partial<K6Point>;
        if (point.type !== "Point" || !point.metric || !point.data) continue;

        if (point.metric === "http_reqs") {
          lastReqs += typeof point.data.value === "number" ? point.data.value : 0;
        }

        if (point.metric === "http_req_failed") {
          // This is a rate (0..1). Count as a failure when it is 1.
          if (typeof point.data.value === "number" && point.data.value >= 1) lastFails += 1;
        }

        if (point.metric === "http_req_duration") {
          if (typeof point.data.value === "number") latencyWindow.push(point.data.value);
          if (latencyWindow.length > 5000) latencyWindow.splice(0, latencyWindow.length - 5000);
        }
      }
    }

    const deltaReqs = lastReqs;
    const deltaFails = lastFails;

    // We can only estimate per-second rates from points; keep it simple: emit totals normalized by elapsed.
    const elapsedSec = Math.max(1, (Date.now() - startAt) / 1000);
    const avgRps = Math.round((deltaReqs / elapsedSec) * 100) / 100;

    const avgLatency = latencyWindow.length
      ? Math.round(latencyWindow.reduce((a, b) => a + b, 0) / latencyWindow.length)
      : 0;

    const successRate = deltaReqs > 0 ? Math.round(((deltaReqs - deltaFails) / deltaReqs) * 100) : 0;

    try {
      await db.collection("stress_tests").updateOne(
        { _id: new ObjectId(testId) },
        {
          $set: {
            lastMetrics: {
              rps: Math.round(avgRps),
              successRate,
              avgLatency,
              errorCount: deltaFails,
              updatedAt: new Date(now),
            },
          },
        }
      );
    } catch {
      // ignore
    }

    const io = getSocketServer();
    if (io) {
      io.to(`test-${testId}`).emit(`test-updates-${testId}`, {
        rps: Math.round(avgRps),
        successRate,
        latency: avgLatency,
        errors: deltaFails,
        timestamp: Date.now(),
      });
    }

    lastEmitAt = now;
  };

  const interval = setInterval(() => {
    void tick();
  }, 250);

  await new Promise<void>((resolve, reject) => {
    child.on("error", (err) => reject(err));
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`k6 exited with code ${code}. ${stderr}`));
    });
  }).finally(() => {
    clearInterval(interval);
  });

  // Read final summary.
  const summaryRaw = fs.readFileSync(summaryPath, "utf8");
  const summary = safeJsonParse(summaryRaw) as Record<string, unknown> | null;

  // Extract key metrics from k6 summary.
  const metrics = (summary && typeof summary.metrics === "object" ? (summary.metrics as Record<string, any>) : null) as
    | Record<string, { values?: Record<string, number> }>
    | null;

  const httpReqs = metrics?.http_reqs?.values?.count ?? 0;
  const httpFailsRate = metrics?.http_req_failed?.values?.rate ?? 0;
  const durationAvg = metrics?.http_req_duration?.values?.avg ?? 0;
  const p50 = metrics?.http_req_duration?.values?.["p(50)"] ?? 0;
  const p95 = metrics?.http_req_duration?.values?.["p(95)"] ?? 0;
  const p99 = metrics?.http_req_duration?.values?.["p(99)"] ?? 0;

  const totalRequests = Math.round(httpReqs);
  const errorCount = Math.round(totalRequests * httpFailsRate);
  const successCount = Math.max(0, totalRequests - errorCount);

  await db.collection("stress_tests").updateOne(
    { _id: new ObjectId(testId) },
    {
      $set: {
        status: "completed",
        completedAt: new Date(),
        results: {
          totalRequests,
          successCount,
          errorCount,
          p50: Math.round(p50),
          p95: Math.round(p95),
          p99: Math.round(p99),
          avgRps: cfg.durationSec > 0 ? totalRequests / cfg.durationSec : 0,
          avgLatency: Math.round(durationAvg),
        },
      },
    }
  );
}
