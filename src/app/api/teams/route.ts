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
    const { name } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Team name is required" }, { status: 400 });
    }

    const db = await getMongoDb();
    const team = {
      name,
      ownerId: new ObjectId(session.user.id),
      members: [
        {
          userId: new ObjectId(session.user.id),
          role: "admin",
        },
      ],
      createdAt: new Date(),
    };

    const result = await db.collection("teams").insertOne(team);

    return NextResponse.json({
      id: result.insertedId,
      name,
    });
  } catch (error) {
    console.error("Team creation error:", error);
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
    const teams = await db.collection("teams").find({
      "members.userId": new ObjectId(session.user.id)
    }).toArray();

    return NextResponse.json(teams);
  } catch (error) {
    console.error("Teams fetch error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
