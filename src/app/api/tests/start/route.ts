import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

import { auth } from "@/lib/auth";
import { getMongoDb } from "@/lib/mongodb";
import { attackEngine } from "@/lib/engine";
import { runK6Test } from "@/lib/k6";

type StartTestRequest = {
  url: string;
  method: string;
  headers: string;
  body?: string;
  engine?: "k6" | "internal";
  loadProfile: {
    concurrency: number;
    durationSec: number;
  };
  regions: string[];
};

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: StartTestRequest;
  try {
    payload = (await req.json()) as StartTestRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!payload?.url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  if (!payload.loadProfile?.concurrency || !payload.loadProfile?.durationSec) {
    return NextResponse.json({ error: "Load profile is required" }, { status: 400 });
  }

  const normalizedUrl = payload.url.trim().replace(/\/$/, "");

  const db = await getMongoDb();
  const now = new Date();

  const doc = {
    userId: new ObjectId(session.user.id),
    url: normalizedUrl,
    config: {
      method: payload.method,
      headers: payload.headers ?? "{}",
      body: payload.body,
      loadProfile: payload.loadProfile,
      regions: Array.isArray(payload.regions) && payload.regions.length > 0 ? payload.regions : ["us-east"],
    },
    status: "running",
    createdAt: now,
    startedAt: now,
  };

  const result = await db.collection("stress_tests").insertOne(doc);
  const testId = String(result.insertedId);

  const engine = payload.engine ?? "k6";

  if (engine === "internal") {
    void attackEngine.startTest(testId, {
      url: normalizedUrl,
      method: payload.method,
      loadProfile: payload.loadProfile,
      headers: payload.headers ?? "{}",
      body: payload.body,
    });
  } else {
    void runK6Test(testId, {
      url: normalizedUrl,
      method: payload.method,
      headers: payload.headers ?? "{}",
      body: payload.body,
      vus: payload.loadProfile.concurrency,
      durationSec: payload.loadProfile.durationSec,
    }).catch(async (e: unknown) => {
      const message = e instanceof Error ? e.message : "Failed to run k6";
      await db.collection("stress_tests").updateOne(
        { _id: new ObjectId(testId) },
        { $set: { status: "failed", completedAt: new Date(), error: message } }
      );
    });
  }

  return NextResponse.json({ testId });
}
