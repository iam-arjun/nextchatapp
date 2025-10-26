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

    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [{ userId: user.id }, { friendId: user.id }],
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, isOnline: true } },
        friend: { select: { id: true, fullName: true, email: true, isOnline: true } },
      },
    });

const friends = Array.from(
  new Map(
    friendships.map(f => {
      const friend = f.userId === user.id ? f.friend : f.user;
      return [friend.id, friend];
    })
  ).values()
);


    return NextResponse.json({ friends });
  } catch (error) {
    console.error("Error fetching friends list:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
