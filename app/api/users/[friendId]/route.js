import { prisma } from "@/lib/prisma";

export async function GET(req, { params }) {
  try {
    const { friendId } =await params;

    // Fetch the user by ID
    const user = await prisma.user.findUnique({
      where: { id: friendId },
      select: {
        id: true,
        fullName: true,
        email: true,
        isOnline: true,
        createdAt: true,
        // optionally include friendship status if needed
      },
    });

    if (!user) {
      return new Response(
        JSON.stringify({ error: "User not found" }),
        { status: 404 }
      );
    }

    return new Response(JSON.stringify({ user }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error(error);
    return new Response(
      JSON.stringify({ error: "Something went wrong" }),
      { status: 500 }
    );
  }
}
