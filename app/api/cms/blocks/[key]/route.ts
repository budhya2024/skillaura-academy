import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { cmsBlocks } from "@/db/schema/cmsBlocks";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/cms/blocks/:key
 * Fetch a single CMS block by key (e.g. hero_slides, counter_metrics)
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const block = await db.query.cmsBlocks.findFirst({
      where: eq(cmsBlocks.blockKey, key),
    });

    if (!block) {
      return NextResponse.json(
        { error: "CMS block not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: block.blockValue,
    });
  } catch (err) {
    console.error("CMS block fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch CMS block" },
      { status: 500 }
    );
  }
}
