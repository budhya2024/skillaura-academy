import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { commissions } from "@/db/schema/commissions";
import { users } from "@/db/schema/users";
import { courses } from "@/db/schema/courses";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/commissions
 * List all commission records
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const records = await db.query.commissions.findMany({
      where: status ? eq(commissions.status, status as any) : undefined,
      with: {
        earner: true,
        course: true,
      },
      orderBy: (commissionsTable, { desc }) => [desc(commissionsTable.createdAt)],
    });

    return NextResponse.json({
      success: true,
      data: records.map((c) => ({
        id: c.id,
        transactionId: c.transactionId,
        earnerId: c.earner?.memberId || "Unknown",
        earnerName: c.earner?.memberId || "Unknown",
        fromMemberId: c.fromMemberId,
        tierType: c.tierType,
        courseName: c.course?.title || "Unknown",
        coursePrice: Number(c.coursePrice || 0),
        commissionAmount: Number(c.commissionAmount || 0),
        bvAmount: Number(c.bvAmount || 0),
        status: c.status,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    console.error("Super-admin commissions fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch commissions" },
      { status: 500 }
    );
  }
}
