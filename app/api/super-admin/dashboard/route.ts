import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { kycRecords } from "@/db/schema/kycRecords";
import { contactInquiries } from "@/db/schema/contactInquiries";
import { payoutRequests } from "@/db/schema/payoutRequests";
import { courses } from "@/db/schema/courses";
import { commissions } from "@/db/schema/commissions";
import { eq, count, sum } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/dashboard
 * Aggregate stats for super-admin overview
 */
export async function GET(req: Request) {
  try {
    // Total students
    const [totalStudents] = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.role, "student"));

    // Pending KYC count
    const [pendingKycCount] = await db
      .select({ count: count() })
      .from(kycRecords)
      .where(eq(kycRecords.status, "pending"));

    // Unread inquiries count
    const [unreadInquiriesCount] = await db
      .select({ count: count() })
      .from(contactInquiries)
      .where(eq(contactInquiries.status, "unread"));

    // Pending payouts count
    const [pendingPayoutCount] = await db
      .select({ count: count() })
      .from(payoutRequests)
      .where(eq(payoutRequests.status, "pending"));

    // Total courses
    const [totalCourses] = await db
      .select({ count: count() })
      .from(courses)
      .where(eq(courses.isPublished, true));

    // Total commissions paid out (credited)
    const [commissionStats] = await db
      .select({
        total: sum(commissions.commissionAmount),
      })
      .from(commissions)
      .where(eq(commissions.status, "credited"));

    return NextResponse.json({
      success: true,
      data: {
        totalStudents: Number(totalStudents?.count || 0),
        totalCourses: Number(totalCourses?.count || 0),
        pendingKyc: Number(pendingKycCount?.count || 0),
        unreadInquiries: Number(unreadInquiriesCount?.count || 0),
        pendingPayouts: Number(pendingPayoutCount?.count || 0),
        totalCommissionsPaid: Number(commissionStats?.total || 0),
      },
    });
  } catch (err) {
    console.error("Super-admin dashboard stats error:", err);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
