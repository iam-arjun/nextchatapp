import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";

// ✅ Get all messages between two users
export async function GET(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = verifyToken(token);
    if (!user) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const recipientId = searchParams.get("recipientId");
    console.log('recipeint',recipientId)

    if (!recipientId)
      return NextResponse.json({ error: "recipientId required" }, { status: 400 });

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: user.id, recipientId:recipientId },
          { senderId: recipientId, recipientId: user.id },
        ],
      },
      include: {
        sender: { select: { id: true, fullName: true } },
        recipient: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    console.log('messages',messages)
    return NextResponse.json(messages);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

// ✅ Send a new message
export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const sender = verifyToken(token);
    if (!sender) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { text, recipientId } = await req.json();
    if (!text || !recipientId)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    const message = await prisma.message.create({
      data: {
        text,
        senderId: sender.id,
        recipientId,
      },
      include: {
        sender: { select: { id: true, fullName: true } },
        recipient: { select: { id: true, fullName: true } },
      },
    });

    return NextResponse.json(message);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}



