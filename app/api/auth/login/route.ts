import { NextResponse } from "next/server";
import { verifyPassword, signToken, setSessionCookie } from "@/lib/auth";
import { findUserByEmailOrMemberId } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { identifier, password } = body;

    if (!identifier || !identifier.trim()) {
      return NextResponse.json(
        { error: "Member ID or email is required" },
        { status: 400 }
      );
    }
    if (!password || password.length < 4) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    // Find user by email or member ID
    const user = await findUserByEmailOrMemberId(identifier.trim());

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Account is deactivated. Contact support." },
        { status: 403 }
      );
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Sign session token
    const token = signToken({
      userId: user.id,
      memberId: user.memberId,
      email: user.email,
      role: user.role,
    });

    // Set session cookie
    await setSessionCookie(token);

    // Determine redirect based on role
    const redirectTo = user.role === "super_admin" ? "/super-admin" : "/admin";

    return NextResponse.json({
      success: true,
      message: "Signed in successfully",
      user: {
        id: user.id,
        memberId: user.memberId,
        email: user.email,
        role: user.role,
      },
      redirectTo,
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
