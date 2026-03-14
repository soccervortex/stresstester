import { getMongoDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { url, method } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const db = await getMongoDb();
    const verificationToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    const target = {
      userId: new ObjectId(session.user.id),
      url: url.replace(/\/$/, ""), // Normalize URL
      status: "pending",
      verificationMethod: method || "file",
      verificationToken,
      createdAt: new Date(),
    };

    const result = await db.collection("targets").insertOne(target);

    return NextResponse.json({
      id: result.insertedId,
      verificationToken,
      status: "pending",
    });
  } catch (error) {
    console.error("Verification initiation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
