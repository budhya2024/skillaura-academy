import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { kycRecords } from "@/db/schema/kycRecords";
import { users } from "@/db/schema/users";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/kyc
 * List KYC records for review
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "pending";

    const records = await db.query.kycRecords.findMany({
      where: eq(kycRecords.status, status as any),
      with: {
        user: true,
      },
      orderBy: (records, { asc }) => [asc(records.submittedDate)],
    });

    return NextResponse.json({
      success: true,
      data: records.map((r) => ({
        id: r.id,
        studentId: r.studentId,
        userId: r.userId,
        userName: r.user?.memberId || "Unknown",
        userEmail: r.user?.email || "",
        docType: r.docType,
        docNumber: r.docNumber,
        frontDocUrl: r.frontDocUrl,
        backDocUrl: r.backDocUrl,
        status: r.status,
        submittedDate: r.submittedDate,
        reviewedDate: r.reviewedDate,
        rejectionReason: r.rejectionReason,
        bankName: r.bankName,
        accountNumber: r.accountNumber,
        ifscCode: r.ifscCode,
        upiId: r.upiId,
        accountHolderName: r.accountHolderName,
      })),
    });
  } catch (err) {
    console.error("Super-admin KYC fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch KYC records" },
      { status: 500 }
    );
  }
}
