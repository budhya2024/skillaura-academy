import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { kycRecords } from "@/db/schema/kycRecords";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/kyc
 * Get KYC status for a student
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const kyc = await db.query.kycRecords.findFirst({
      where: eq(kycRecords.userId, Number(userId)),
    });

    if (!kyc) {
      return NextResponse.json({
        success: true,
        data: { status: "not_submitted" },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: kyc.studentId,
        docType: kyc.docType,
        docNumber: kyc.docNumber,
        status: kyc.status,
        submittedDate: kyc.submittedDate,
        reviewedDate: kyc.reviewedDate,
        rejectionReason: kyc.rejectionReason,
        bankName: kyc.bankName,
        accountNumber: kyc.accountNumber,
        ifscCode: kyc.ifscCode,
        upiId: kyc.upiId,
        accountHolderName: kyc.accountHolderName,
      },
    });
  } catch (err) {
    console.error("KYC fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch KYC" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/student/kyc
 * Submit KYC documents and banking details
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      userId,
      studentId,
      docType,
      docNumber,
      frontDocUrl,
      backDocUrl,
      bankName,
      accountNumber,
      ifscCode,
      upiId,
      accountHolderName,
    } = body;

    if (!userId || !studentId || !docType || !docNumber || !frontDocUrl) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check if KYC already exists
    const existing = await db.query.kycRecords.findFirst({
      where: eq(kycRecords.userId, Number(userId)),
    });

    if (existing) {
      return NextResponse.json(
        { error: "KYC already submitted. Contact admin for review." },
        { status: 409 }
      );
    }

    await db.insert(kycRecords).values({
      userId: Number(userId),
      studentId,
      docType: docType as any,
      docNumber,
      frontDocUrl,
      backDocUrl: backDocUrl || null,
      status: "pending",
      bankName: bankName || null,
      accountNumber: accountNumber || null,
      ifscCode: ifscCode || null,
      upiId: upiId || null,
      accountHolderName: accountHolderName || null,
    });

    return NextResponse.json({
      success: true,
      message: "KYC submitted successfully. Awaiting verification.",
    });
  } catch (err) {
    console.error("KYC submission error:", err);
    return NextResponse.json(
      { error: "Failed to submit KYC" },
      { status: 500 }
    );
  }
}
