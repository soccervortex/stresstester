import { getMongoDb } from "@/lib/mongodb";
import { auth } from "@/lib/auth";
import { verify2FAToken } from "@/lib/2fa";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { token } = await req.json();
    const db = await getMongoDb();
    const user = await db.collection("users").findOne({ _id: new ObjectId(session.user.id) });

    if (!user || !user.tempTwoFactorSecret) {
      return NextResponse.json({ error: "2FA setup not initiated" }, { status: 400 });
    }

    const isValid = verify2FAToken(token, user.tempTwoFactorSecret);

    if (isValid) {
      await db.collection("users").updateOne(
        { _id: new ObjectId(session.user.id) },
        { 
          $set: { 
            twoFactorSecret: user.tempTwoFactorSecret, 
            isTwoFactorEnabled: true 
          },
          $unset: { tempTwoFactorSecret: "" }
        }
      );
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: "Invalid verification code" }, { status: 400 });
    }
  } catch (error) {
    console.error("2FA verify error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
