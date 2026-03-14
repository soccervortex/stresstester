import { auth, OWNER_EMAIL } from "@/lib/auth";
import { getMongoDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isOwner = session.user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase();

  try {
    const { url, method } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const db = await getMongoDb();
    
    // Check if target already exists and is verified
    if (!isOwner) {
      const existing = await db.collection("targets").findOne({
        url: url.replace(/\/$/, ""),
        status: "verified"
      });
      if (existing) {
        // If someone else verified it, we might still want this user to verify it for themselves
        // or we check if this specific user has it verified.
      }
    }

    const verificationToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    const target = {
      userId: new ObjectId(session.user.id),
      url: url.replace(/\/$/, ""), // Normalize URL
      status: isOwner ? "verified" : "pending",
      verificationMethod: method || "file",
      verificationToken,
      metaTagName: `stress-test-verify-${verificationToken.substring(0, 8)}`,
      createdAt: new Date(),
      verifiedAt: isOwner ? new Date() : undefined,
    };

    const result = await db.collection("targets").insertOne(target);

    return NextResponse.json({
      id: result.insertedId,
      verificationToken,
      status: target.status,
    });
  } catch (error) {
    console.error("Verification initiation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
