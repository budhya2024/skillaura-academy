import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/students
 * List all students with profiles
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") || "student";
    const search = searchParams.get("search") || "";

    const students = await db.query.users.findMany({
      where: (u, { and, like }) =>
        and(
          eq(u.role, role as any),
          search ? like(u.memberId, `%${search}%`) : undefined
        ),
      with: {
        profile: true,
        kycRecord: true,
      },
      orderBy: (u, { desc }) => [desc(u.createdAt)],
    });

    return NextResponse.json({
      success: true,
      data: students.map((s) => ({
        id: s.id,
        memberId: s.memberId,
        email: s.email,
        role: s.role,
        sponsorId: s.sponsorId,
        phone: s.phone,
        isActive: s.isActive,
        createdAt: s.createdAt,
        profile: s.profile
          ? {
              studentId: s.profile.studentId,
              rank: s.profile.rank,
              legPosition: s.profile.legPosition,
              level: s.profile.level,
              packageEnrolled: s.profile.packageEnrolled,
              packagePrice: s.profile.packagePrice,
              personalActiveSales: s.profile.personalActiveSales,
              directReferrals: s.profile.directReferrals,
              totalEarnings: Number(s.profile.totalEarnings || 0),
              walletBalance: Number(s.profile.walletBalance || 0),
              phone: s.profile.phone,
              address: s.profile.address,
            }
          : null,
        kyc: s.kycRecord
          ? {
              status: s.kycRecord.status,
              docType: s.kycRecord.docType,
              docNumber: s.kycRecord.docNumber,
              submittedDate: s.kycRecord.submittedDate,
              reviewedDate: s.kycRecord.reviewedDate,
              rejectionReason: s.kycRecord.rejectionReason,
            }
          : { status: "not_submitted" },
      })),
    });
  } catch (err) {
    console.error("Super-admin students fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch students" },
      { status: 500 }
    );
  }
}
