import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";

// ✅ Get all friends of current user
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
        user: true,
        friend: true,
      },
    });

    const friends = friendships.map((f) =>
      f.userId === user.id ? f.friend : f.user
    );

    return NextResponse.json(friends);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to fetch friends" },
      { status: 500 }
    );
  }
}

// ✅ Add new friend
export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = verifyToken(token);
    if (!user)
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { friendId } = await req.json();

    if (friendId === user.id)
      return NextResponse.json(
        { error: "Cannot add yourself" },
        { status: 400 }
      );

    // Avoid duplicate friendship
    const exists = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: user.id, friendId },
          { userId: friendId, friendId: user.id },
        ],
      },
    });
    if (exists)
      return NextResponse.json({ message: "Already friends" }, { status: 200 });

    const friendship = await prisma.friendship.create({
      data: { userId: user.id, friendId },
    });

    return NextResponse.json(friendship);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to add friend" },
      { status: 500 }
    );
  }
}
