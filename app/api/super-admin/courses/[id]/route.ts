import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { courses } from "@/db/schema/courses";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * PUT /api/super-admin/courses/:id
 * Update a course
 */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const [course] = await db
      .update(courses)
      .set(body)
      .where(eq(courses.id, Number(id)))
      .returning();

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: course });
  } catch (err) {
    console.error("Course update error:", err);
    return NextResponse.json(
      { error: "Failed to update course" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/super-admin/courses/:id
 * Delete a course
 */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.delete(courses).where(eq(courses.id, Number(id)));
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Course delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete course" },
      { status: 500 }
    );
  }
}
