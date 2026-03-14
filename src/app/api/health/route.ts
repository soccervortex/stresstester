import { NextResponse } from "next/server";
import { getMongoDb } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  try {
    const db = await getMongoDb();
    await db.command({ ping: 1 });
    return NextResponse.json({ ok: true, mongo: "ok" });
  } catch (e) {
    return NextResponse.json(
      { ok: false, mongo: "error", error: (e as Error).message },
      { status: 503 }
    );
  }
}
