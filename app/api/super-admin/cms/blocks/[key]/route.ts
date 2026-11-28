import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { cmsBlocks } from "@/db/schema/cmsBlocks";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/super-admin/cms/blocks/:key
 * Fetch a single CMS block (super-admin)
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

    return NextResponse.json({ success: true, data: block });
  } catch (err) {
    console.error("Super-admin CMS block fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch CMS block" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/super-admin/cms/blocks/:key
 * Update a single CMS block (super-admin)
 */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const body = await req.json();
    const { blockValue } = body;

    if (blockValue === undefined) {
      return NextResponse.json(
        { error: "blockValue is required" },
        { status: 400 }
      );
    }

    const [result] = await db
      .update(cmsBlocks)
      .set({ blockValue, updatedAt: new Date() })
      .where(eq(cmsBlocks.blockKey, key))
      .returning();

    if (!result) {
      return NextResponse.json(
        { error: "CMS block not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    console.error("Super-admin CMS block update error:", err);
    return NextResponse.json(
      { error: "Failed to update CMS block" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/super-admin/cms/blocks/:key
 * Delete a CMS block (super-admin)
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    await db.delete(cmsBlocks).where(eq(cmsBlocks.blockKey, key));
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Super-admin CMS block delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete CMS block" },
      { status: 500 }
    );
  }
}
