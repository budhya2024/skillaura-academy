import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { commissions } from "@/db/schema/commissions";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/commissions
 * Get commission ledger for a student
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const commissionRecords = await db.query.commissions.findMany({
      where: eq(commissions.userId, Number(userId)),
      orderBy: (commissionsTable, { desc }) => [desc(commissionsTable.createdAt)],
    });

    return NextResponse.json({
      success: true,
      data: commissionRecords,
    });
  } catch (err) {
    console.error("Commissions fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch commissions" },
      { status: 500 }
    );
  }
}
