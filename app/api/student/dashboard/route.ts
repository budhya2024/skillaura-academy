import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { enrollments } from "@/db/schema/enrollments";
import { commissions } from "@/db/schema/commissions";
import { eq, and, sum, count } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/dashboard
 * Student dashboard KPIs
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const uid = Number(userId);

    // Fetch user profile
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, uid));

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Count enrollments and completed courses
    const [totalEnrollments] = await db
      .select({ total: count(enrollments.id) })
      .from(enrollments)
      .where(eq(enrollments.userId, uid));

    const [completedCourses] = await db
      .select({ completed: count(enrollments.id) })
      .from(enrollments)
      .where(
        and(
          eq(enrollments.userId, uid),
          eq(enrollments.status, "completed")
        )
      );

    // Total commissions earned
    const commissionStats = await db
      .select({
        totalEarnings: sum(commissions.commissionAmount),
      })
      .from(commissions)
      .where(and(eq(commissions.userId, uid), eq(commissions.status, "credited")));

    return NextResponse.json({
      success: true,
      data: {
        memberId: profile.studentId,
        rank: profile.rank,
        legPosition: profile.legPosition,
        level: profile.level,
        packageEnrolled: profile.packageEnrolled,
        packagePrice: profile.packagePrice,
        personalActiveSales: profile.personalActiveSales,
        directReferrals: profile.directReferrals,
        totalEarnings: Number(profile.totalEarnings || 0),
        walletBalance: Number(profile.walletBalance || 0),
        totalEnrollments: Number(totalEnrollments?.total || 0),
        completedCourses: Number(completedCourses?.completed || 0),
        totalCommissionEarned: Number(commissionStats[0]?.totalEarnings || 0),
      },
    });
  } catch (err) {
    console.error("Student dashboard error:", err);
    return NextResponse.json(
      { error: "Failed to fetch dashboard" },
      { status: 500 }
    );
  }
}
