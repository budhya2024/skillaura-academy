import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { contactInquiries } from "@/db/schema/contactInquiries";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * PATCH /api/contact/inquiries/:id
 * Super-admin: mark inquiry as read/unread
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { status } = body;

    if (!status || !["unread", "read"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be 'unread' or 'read'" },
        { status: 400 }
      );
    }

    const [inquiry] = await db
      .update(contactInquiries)
      .set({ status: status as "unread" | "read" })
      .where(eq(contactInquiries.id, Number(id)))
      .returning();

    if (!inquiry) {
      return NextResponse.json(
        { error: "Inquiry not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: inquiry });
  } catch (err) {
    console.error("Inquiry update error:", err);
    return NextResponse.json(
      { error: "Failed to update inquiry" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/contact/inquiries/:id
 * Super-admin: delete an inquiry
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.delete(contactInquiries).where(eq(contactInquiries.id, Number(id)));
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Inquiry delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete inquiry" },
      { status: 500 }
    );
  }
}
