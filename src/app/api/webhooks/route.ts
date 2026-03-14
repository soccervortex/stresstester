import { getMongoDb } from "@/lib/mongodb";
import { auth } from "@/lib/auth";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { url, name, criteria, enabled } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "Webhook URL is required" }, { status: 400 });
    }

    const db = await getMongoDb();
    const webhook = {
      userId: new ObjectId(session.user.id),
      url,
      name: name || "Default Webhook",
      criteria: criteria || {
        maxErrorRate: 5,
        maxLatencyP95: 2000,
      },
      enabled: enabled ?? true,
      createdAt: new Date(),
    };

    const result = await db.collection("webhooks").insertOne(webhook);

    return NextResponse.json({ id: result.insertedId, ...webhook });
  } catch (error: unknown) {
    console.error("Webhook creation error:", error);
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
    const webhooks = await db.collection("webhooks").find({
      userId: new ObjectId(session.user.id)
    }).toArray();

    return NextResponse.json(webhooks);
  } catch (error) {
    console.error("Webhooks fetch error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
