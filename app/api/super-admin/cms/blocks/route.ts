import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { cmsBlocks } from "@/db/schema/cmsBlocks";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/cms/blocks
 * List all CMS blocks (super-admin)
 */
export async function GET() {
  try {
    const blocks = await db.query.cmsBlocks.findMany();
    return NextResponse.json({ success: true, data: blocks });
  } catch (err) {
    console.error("Super-admin CMS list error:", err);
    return NextResponse.json(
      { error: "Failed to list CMS blocks" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/super-admin/cms/blocks
 * Create or upsert a CMS block
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { blockKey, blockValue } = body;

    if (!blockKey || blockValue === undefined) {
      return NextResponse.json(
        { error: "blockKey and blockValue are required" },
        { status: 400 }
      );
    }

    const existing = await db.query.cmsBlocks.findFirst({
      where: eq(cmsBlocks.blockKey, blockKey),
    });

    let result;
    if (existing) {
      [result] = await db
        .update(cmsBlocks)
        .set({ blockValue, updatedAt: new Date() })
        .where(eq(cmsBlocks.blockKey, blockKey))
        .returning();
    } else {
      [result] = await db
        .insert(cmsBlocks)
        .values({ blockKey, blockValue })
        .returning();
    }

    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    console.error("Super-admin CMS upsert error:", err);
    return NextResponse.json(
      { error: "Failed to save CMS block" },
      { status: 500 }
    );
  }
}
