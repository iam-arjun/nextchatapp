// app/api/me/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";

export async function GET() {
  try {
    const cookieStore =await cookies();
    const token = cookieStore.get("token")?.value;
    console.log('token',token)

    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const user = verifyToken(token);
    console.log(user)
    return NextResponse.json({ user });
  } catch (err) {
    console.error("GET /api/me error:", err);
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
}
