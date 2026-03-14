import { getMongoDb } from "@/lib/mongodb";
import { auth } from "@/lib/auth";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { name } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const db = await getMongoDb();
    const key = `sk_${crypto.randomBytes(24).toString("hex")}`;
    const hashedKey = crypto.createHash("sha256").update(key).digest("hex");

    const apiKey = {
      userId: new ObjectId(session.user.id),
      name,
      key: hashedKey,
      lastFour: key.slice(-4),
      createdAt: new Date(),
    };

    await db.collection("api_keys").insertOne(apiKey);

    return NextResponse.json({ key, name });
  } catch (error) {
    console.error("API Key generation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getMongoDb();
    const keys = await db.collection("api_keys").find({
      userId: new ObjectId(session.user.id)
    }).project({ key: 0 }).toArray();

    return NextResponse.json(keys);
  } catch (error) {
    console.error("API Key fetch error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
