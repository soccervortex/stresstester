import { getMongoDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import dns from "dns/promises";
import { parse } from "node-html-parser";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { targetId } = await req.json();

    if (!targetId) {
      return NextResponse.json({ error: "Target ID is required" }, { status: 400 });
    }

    const db = await getMongoDb();
    const target = await db.collection("targets").findOne({
      _id: new ObjectId(targetId),
      userId: new ObjectId(session.user.id),
    });

    if (!target) {
      return NextResponse.json({ error: "Target not found" }, { status: 404 });
    }

    let verified = false;

    if (target.verificationMethod === "file") {
      try {
        const verifyUrl = `${target.url}/stress-verify.txt`;
        const response = await fetch(verifyUrl, { cache: "no-store" });
        const text = await response.text();
        if (text.trim() === target.verificationToken) {
          verified = true;
        }
      } catch (e) {
        console.error("File verification failed:", e);
      }
    } else if (target.verificationMethod === "dns") {
      try {
        const domain = new URL(target.url).hostname;
        const records = await dns.resolveTxt(domain);
        const expected = `stress-verify=${target.verificationToken}`;
        verified = records.some((record) => record.includes(expected));
      } catch (e) {
        console.error("DNS verification failed:", e);
      }
    } else if (target.verificationMethod === "meta") {
      try {
        const response = await fetch(target.url, { cache: "no-store" });
        const html = await response.text();
        const root = parse(html);
        const metaTag = root.querySelector(`meta[name="${target.metaTagName}"]`);
        if (metaTag && metaTag.getAttribute("content") === target.verificationToken) {
          verified = true;
        }
      } catch (e) {
        console.error("Meta tag verification failed:", e);
      }
    }

    if (verified) {
      await db.collection("targets").updateOne(
        { _id: target._id },
        { $set: { status: "verified", verifiedAt: new Date() } }
      );
      return NextResponse.json({ status: "verified" });
    } else {
      return NextResponse.json({ status: "failed", message: "Verification check failed. Please ensure the token is correctly placed." });
    }
  } catch (error) {
    console.error("Verification check error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
