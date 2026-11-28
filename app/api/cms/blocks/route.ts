import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { cmsBlocks } from "@/db/schema/cmsBlocks";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/cms/blocks
 * Fetch all CMS blocks for public rendering (hero slides, counters, FAQs, etc.)
 */
export async function GET() {
  try {
    const blocks = await db.query.cmsBlocks.findMany();
    // Convert array of {blockKey, blockValue} into a keyed object for easy client use
    const data: Record<string, unknown> = {};
    for (const block of blocks) {
      data[block.blockKey] = block.blockValue;
    }
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("CMS blocks fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch CMS blocks" },
      { status: 500 }
    );
  }
}
