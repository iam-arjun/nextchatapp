import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = verifyToken(token);
    if (!user)
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const currentUserId = user.id;

    // Fetch all users except current user
    const allUsers = await prisma.user.findMany({
      where: { NOT: { id: currentUserId } },
      include: {
        sentRequests: true,
        receivedRequests: true,
        friendships: true,
        friendOf: true,
      },
    });

 
    const usersWithStatus = allUsers.map((u) => {
      // Check if a friendship exists (either side)

      const friendshipExists =
        u.friendships.some((f) => f.friendId === currentUserId) ||
        u.friendOf.some((f) => f.userId === currentUserId);

 
      // Check if current user sent a request to this user
      const sentRequest = u.receivedRequests.find(
        (r) => r.senderId === currentUserId
      );
 
      // Check if this user sent a request to current user
      const receivedRequest = u.sentRequests.find(
        (r) => r.recipientId === currentUserId
      );

      let friendshipStatus = "none";
      let requestId = null;

      if (friendshipExists) {
        friendshipStatus = "friends";
      } else if (sentRequest && sentRequest.status === "pending") {
        friendshipStatus = "pending";
        requestId = sentRequest.id;
      } else if (receivedRequest && receivedRequest.status === "pending") {
        friendshipStatus = "incoming";
        requestId = receivedRequest.id;
      }

      return {
        id: u.id,
        name: u.fullName,
        friendshipStatus,
        friendRequestId: requestId,
      };
    });

    return NextResponse.json({
      users: usersWithStatus,
      currentUser: { id: currentUserId },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
