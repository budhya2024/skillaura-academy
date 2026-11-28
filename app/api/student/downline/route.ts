import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { downlineLinks } from "@/db/schema/downlineLinks";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/downline
 * Get downline tree for a student
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sponsorMemberId = searchParams.get("sponsorMemberId");
    const level = searchParams.get("level");

    if (!sponsorMemberId) {
      return NextResponse.json(
        { error: "sponsorMemberId is required" },
        { status: 400 }
      );
    }

    const filters: any = { sponsorMemberId };
    if (level) {
      filters.level = Number(level);
    }

    const downline = await db.query.downlineLinks.findMany({
      where: filters,
      with: {
        member: {
          with: {
            profile: true,
          },
        },
      },
      orderBy: (links, { asc }) => [asc(links.level), asc(links.createdAt)],
    });

    return NextResponse.json({
      success: true,
      data: downline.map((link) => ({
        id: link.downlineMemberId,
        name: link.member?.memberId || "Unknown",
        email: link.member?.email || "",
        phone: link.member?.phone || "",
        sponsorId: link.sponsorMemberId,
        sponsorName: link.member?.memberId || "Unknown",
        level: link.level,
        leg: link.leg,
        package: link.member?.profile?.packageEnrolled || "N/A",
        rank: link.member?.profile?.rank || "Bronze Starter",
        status: "active",
        personalActiveSales: link.member?.profile?.personalActiveSales || 0,
        totalCommission: Number(link.member?.profile?.totalEarnings || 0),
        joinDate: link.createdAt,
        directs: link.member?.profile?.directReferrals || 0,
      })),
    });
  } catch (err) {
    console.error("Downline fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch downline" },
      { status: 500 }
    );
  }
}
