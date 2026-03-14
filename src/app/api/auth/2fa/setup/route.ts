import { getMongoDb } from "@/lib/mongodb";
import { auth } from "@/lib/auth";
import { generate2FASecret, generateQRCode } from "@/lib/2fa";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { secret, otpauth } = generate2FASecret(session.user.email);
    const qrCodeUrl = await generateQRCode(otpauth);

    const db = await getMongoDb();
    await db.collection("users").updateOne(
      { _id: new ObjectId(session.user.id) },
      { $set: { tempTwoFactorSecret: secret } }
    );

    return NextResponse.json({ qrCodeUrl, secret });
  } catch (error) {
    console.error("2FA setup error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
