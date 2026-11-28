import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { kycRecords } from "@/db/schema/kycRecords";
import { userProfiles } from "@/db/schema/userProfiles";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * PATCH /api/super-admin/kyc/:id/verify
 * Approve or reject a KYC record
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { status, rejectionReason } = body;

    if (!status || !["pending", "verified", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const [kyc] = await db
      .update(kycRecords)
      .set({
        status: status as any,
        reviewedDate: new Date(),
        rejectionReason:
          status === "rejected" ? rejectionReason || null : null,
      })
      .where(eq(kycRecords.id, Number(id)))
      .returning();

    if (!kyc) {
      return NextResponse.json({ error: "KYC record not found" }, { status: 404 });
    }

    // If verified, ensure user profile exists
    if (status === "verified") {
      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, kyc.userId));
      if (!profile) {
        await db.insert(userProfiles).values({
          userId: kyc.userId,
          studentId: kyc.studentId,
          rank: "Bronze Starter",
          legPosition: "left",
          level: 0,
          personalActiveSales: 0,
          directReferrals: 0,
          totalEarnings: "0.00",
          walletBalance: "0.00",
          phone: null,
          address: null,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `KYC ${status} successfully.`,
      data: kyc,
    });
  } catch (err) {
    console.error("KYC verify error:", err);
    return NextResponse.json(
      { error: "Failed to update KYC status" },
      { status: 500 }
    );
  }
}
