import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const sender = verifyToken(token);
    if (!sender)
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { recipientId } = await req.json();
    if (!recipientId)
      return NextResponse.json(
        { error: "recipientId required" },
        { status: 400 }
      );

    if (recipientId === sender.id)
      return NextResponse.json(
        { error: "You cannot send a friend request to yourself" },
        { status: 400 }
      );

    // Check if a friend request or friendship already exists
    const existingRequest = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: sender.id, recipientId: recipientId },
          { senderId: recipientId, recipientId: sender.id },
        ],
      },
    });

    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: sender.id, friendId: recipientId },
          { userId: recipientId, friendId: sender.id },
        ],
      },
    });

    if (existingRequest || existingFriendship) {
      return NextResponse.json(
        { message: "Friend request or friendship already exists" },
        { status: 200 }
      );
    }

    // Create new friend request
    await prisma.friendRequest.create({
      data: {
        senderId: sender.id,
        recipientId,
        status: "pending",
      },
    });

    return NextResponse.json({ message: "Friend request sent successfully" });
  } catch (error) {
    console.error("Send Friend Request Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
