import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/referral-link
 * Get referral link for a student
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const [user] = await db
      .select({ memberId: users.memberId })
      .from(users)
      .where(eq(users.id, Number(userId)));

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const referralUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/register?ref=${user.memberId}`;

    return NextResponse.json({
      success: true,
      data: {
        referralUrl,
        memberId: user.memberId,
      },
    });
  } catch (err) {
    console.error("Referral link error:", err);
    return NextResponse.json(
      { error: "Failed to generate referral link" },
      { status: 500 }
    );
  }
}
