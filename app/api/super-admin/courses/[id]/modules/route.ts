import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { courseModules } from "@/db/schema/courseModules";
import { courses } from "@/db/schema/courses";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * POST /api/super-admin/courses/:id/modules
 * Add a module to a course
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, duration, sortOrder } = body;

    if (!title || !duration) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify course exists
    const [course] = await db
      .select()
      .from(courses)
      .where(eq(courses.id, Number(id)));

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const [module] = await db
      .insert(courseModules)
      .values({
        courseId: Number(id),
        title,
        duration,
        sortOrder: sortOrder || 0,
      })
      .returning();

    return NextResponse.json({ success: true, data: module });
  } catch (err) {
    console.error("Module create error:", err);
    return NextResponse.json(
      { error: "Failed to create module" },
      { status: 500 }
    );
  }
}
