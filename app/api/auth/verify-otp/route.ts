import { NextResponse } from "next/server";
import { verifyOtpCode, signToken, setSessionCookie } from "@/lib/auth";
import { users } from "@/db/schema/users";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, email, code } = body;

    if (!userId || !email || !code) {
      return NextResponse.json(
        { error: "User ID, email, and OTP code are required" },
        { status: 400 }
      );
    }

    // Verify OTP
    const isValid = await verifyOtpCode(Number(userId), email, code);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid or expired OTP code" },
        { status: 400 }
      );
    }

    // Mark email as verified
    await db
      .update(users)
      .set({ emailVerified: true })
      .where(eq(users.id, Number(userId)));

    // Fetch the user to build session payload
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, Number(userId)))
      .limit(1);

    if (user.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const u = user[0];

    // Sign session token
    const token = signToken({
      userId: u.id,
      memberId: u.memberId,
      email: u.email,
      role: u.role,
    });

    // Set session cookie
    await setSessionCookie(token);

    // Determine redirect based on role
    const redirectTo = u.role === "super_admin" ? "/super-admin" : "/admin";

    return NextResponse.json({
      success: true,
      message: "OTP verified. Account activated.",
      user: {
        id: u.id,
        memberId: u.memberId,
        email: u.email,
        role: u.role,
      },
      redirectTo,
    });
  } catch (err) {
    console.error("OTP verification error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
