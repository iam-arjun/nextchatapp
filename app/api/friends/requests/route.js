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

    const requests = await prisma.friendRequest.findMany({
      where: { recipientId: user.id },
      include: { sender: { select: { id: true, fullName: true } } },
    });

    return NextResponse.json(requests);
  } catch (error) {
    throw new Error(error);
  }
}
