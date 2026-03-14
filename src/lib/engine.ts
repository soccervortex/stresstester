import axios from "axios";
import { getMongoDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { getSocketServer } from "@/lib/socket";

export interface TestStats {
  timestamp: number;
  requests: number;
  success: number;
  errors: number;
  latency: number;
}

export class AttackEngine {
  private activeTests: Map<string, boolean> = new Map();

  async startTest(testId: string, config: { url: string, method: string, loadProfile: { concurrency: number, durationSec: number }, headers: string, body?: string }) {
    if (this.activeTests.has(testId)) return;
    this.activeTests.set(testId, true);

    const { url, method, loadProfile, headers, body } = config;
    const { concurrency, durationSec } = loadProfile;
    const db = await getMongoDb();

    console.log(`Starting attack on ${url} with ${concurrency} VUs for ${durationSec}s`);

    const startTime = Date.now();
    const endTime = startTime + durationSec * 1000;
    
    let totalRequests = 0;
    let successCount = 0;
    let errorCount = 0;
    const latencies: number[] = [];

    let lastEmitAt = Date.now();
    let lastEmitTotal = 0;
    let lastEmitSuccess = 0;
    let lastEmitErrors = 0;

    // Simple worker loop for each VU
    const workers = Array.from({ length: concurrency }).map(async () => {
      while (Date.now() < endTime && this.activeTests.get(testId)) {
        const reqStart = Date.now();
        try {
          await axios({
            url,
            method,
            headers: JSON.parse(headers || "{}"),
            data: body ? JSON.parse(body) : undefined,
            timeout: 5000,
          });
          successCount++;
        } catch {
          errorCount++;
        }
        const reqEnd = Date.now();
        latencies.push(reqEnd - reqStart);
        totalRequests++;

        const now = Date.now();
        if (now - lastEmitAt >= 1000) {
          const io = getSocketServer();
          if (!io) {
            lastEmitAt = now;
            continue;
          }

          const deltaTotal = totalRequests - lastEmitTotal;
          const deltaSuccess = successCount - lastEmitSuccess;
          const deltaErrors = errorCount - lastEmitErrors;

          const windowLatency = latencies.slice(-Math.min(latencies.length, Math.max(10, deltaTotal)));
          const avgLatency = windowLatency.length
            ? Math.round(windowLatency.reduce((a, b) => a + b, 0) / windowLatency.length)
            : 0;

          const rps = deltaTotal;
          const successRate = deltaTotal > 0 ? Math.round((deltaSuccess / deltaTotal) * 100) : 0;

          try {
            await db.collection("stress_tests").updateOne(
              { _id: new ObjectId(testId) },
              {
                $set: {
                  lastMetrics: {
                    rps,
                    successRate,
                    avgLatency,
                    errorCount: deltaErrors,
                    updatedAt: new Date(now),
                  },
                },
              }
            );
          } catch {
            // ignore
          }

          io.to(`test-${testId}`).emit(`test-updates-${testId}`, {
            rps,
            successRate,
            latency: avgLatency,
            errors: deltaErrors,
            timestamp: now,
          });

          lastEmitAt = now;
          lastEmitTotal = totalRequests;
          lastEmitSuccess = successCount;
          lastEmitErrors = errorCount;
        }

        // Small delay to prevent local socket exhaustion in dev
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    });

    await Promise.all(workers);

    // Calculate percentiles
    latencies.sort((a, b) => a - b);
    const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
    const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
    const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;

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
            p50,
            p95,
            p99,
            avgRps: totalRequests / durationSec,
          }
        }
      }
    );

    this.activeTests.delete(testId);
  }

  stopTest(testId: string) {
    this.activeTests.set(testId, false);
  }
}

export const attackEngine = new AttackEngine();
