// app/api/friends/accept/route.js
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

    const user = verifyToken(token);
    if (!user)
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { requestId } = await req.json();
    if (!requestId)
      return NextResponse.json(
        { error: "requestId required" },
        { status: 400 }
      );

    // Find the friend request
    const friendRequest = await prisma.friendRequest.findUnique({
      where: { id: requestId },
    });
    if (!friendRequest)
      return NextResponse.json({ error: "Request not found" }, { status: 404 });

    // Update status to accepted
    await prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: "accepted" },
    });

    // Create mutual friendships
    await prisma.friendship.createMany({
      data: [
        { userId: friendRequest.senderId, friendId: friendRequest.recipientId },
        { userId: friendRequest.recipientId, friendId: friendRequest.senderId },
      ],
    });

    return NextResponse.json({ message: "Friend request accepted" });
  } catch (error) {
    console.error("Error accepting request:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
