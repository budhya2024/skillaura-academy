import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { payoutRequests } from "@/db/schema/payoutRequests";
import { users } from "@/db/schema/users";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/payouts
 * List all payout requests
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "pending";

    const payouts = await db.query.payoutRequests.findMany({
      where: status ? eq(payoutRequests.status, status as any) : undefined,
      with: {
        user: true,
      },
      orderBy: (payouts, { desc }) => [desc(payouts.requestedAt)],
    });

    return NextResponse.json({
      success: true,
      data: payouts.map((p) => ({
        id: p.id,
        payoutRef: p.payoutRef,
        memberId: p.user?.memberId || "Unknown",
        memberName: p.user?.memberId || "Unknown",
        amount: Number(p.amount || 0),
        method: p.method,
        accountDetails: p.accountDetails,
        status: p.status,
        payoutReference: p.payoutReference,
        requestedAt: p.requestedAt,
        processedAt: p.processedAt,
      })),
    });
  } catch (err) {
    console.error("Super-admin payouts fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch payouts" },
      { status: 500 }
    );
  }
}
