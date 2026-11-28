import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { payoutRequests } from "@/db/schema/payoutRequests";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/payouts
 * List payout requests for a student
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const payouts = await db.query.payoutRequests.findMany({
      where: eq(payoutRequests.userId, Number(userId)),
      orderBy: (payouts, { desc }) => [desc(payouts.requestedAt)],
    });

    return NextResponse.json({ success: true, data: payouts });
  } catch (err) {
    console.error("Payouts fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch payouts" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/student/payouts
 * Request a payout
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, amount, method, accountDetails } = body;

    if (!userId || !amount || !method || !accountDetails) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check wallet balance
    const { userProfiles } = await import("@/db/schema/userProfiles");
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, Number(userId)));

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const walletBalance = Number(profile.walletBalance || 0);
    const requestedAmount = Number(amount);

    if (requestedAmount > walletBalance) {
      return NextResponse.json(
        { error: "Insufficient wallet balance" },
        { status: 400 }
      );
    }

    const payoutRef = `PAY-${Date.now()}`;
    await db.insert(payoutRequests).values({
      payoutRef,
      userId: Number(userId),
      amount: requestedAmount.toString(),
      method: method as any,
      accountDetails,
      status: "pending",
    });

    return NextResponse.json({
      success: true,
      message: "Payout request submitted successfully.",
      data: { payoutRef, amount: requestedAmount, method, status: "pending" },
    });
  } catch (err) {
    console.error("Payout request error:", err);
    return NextResponse.json(
      { error: "Failed to request payout" },
      { status: 500 }
    );
  }
}
