import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { payoutRequests } from "@/db/schema/payoutRequests";
import { userProfiles } from "@/db/schema/userProfiles";
import { kycRecords } from "@/db/schema/kycRecords";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * PATCH /api/super-admin/payouts/:id/approve
 * Approve or reject a payout request
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { status, payoutReference } = body;

    if (!status || !["approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const [payout] = await db
      .update(payoutRequests)
      .set({
        status: status as any,
        payoutReference: payoutReference || null,
        processedAt: new Date(),
      })
      .where(eq(payoutRequests.id, Number(id)))
      .returning();

    if (!payout) {
      return NextResponse.json({ error: "Payout request not found" }, { status: 404 });
    }

    // If approved, verify KYC is complete before deducting wallet
    if (status === "approved") {
      const [kyc] = await db
        .select()
        .from(kycRecords)
        .where(eq(kycRecords.userId, payout.userId));

      if (!kyc || kyc.status !== "verified") {
        // Revert the payout status since KYC is not verified
        await db
          .update(payoutRequests)
          .set({ status: "pending", processedAt: null, payoutReference: null })
          .where(eq(payoutRequests.id, Number(id)));

        return NextResponse.json(
          {
            error: "KYC not verified. Student must complete KYC verification before payout can be approved.",
          },
          { status: 400 }
        );
      }

      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, payout.userId));

      if (profile) {
        const currentBalance = Number(profile.walletBalance || 0);
        const payoutAmount = Number(payout.amount || 0);
        const newBalance = Math.max(0, currentBalance - payoutAmount);

        await db
          .update(userProfiles)
          .set({ walletBalance: newBalance.toString() })
          .where(eq(userProfiles.userId, payout.userId));
      }
    }

    return NextResponse.json({
      success: true,
      message: `Payout ${status} successfully.`,
      data: payout,
    });
  } catch (err) {
    console.error("Payout approve error:", err);
    return NextResponse.json(
      { error: "Failed to update payout status" },
      { status: 500 }
    );
  }
}
