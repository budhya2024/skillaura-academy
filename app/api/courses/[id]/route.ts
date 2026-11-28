import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { courses } from "@/db/schema/courses";
import { courseModules } from "@/db/schema/courseModules";
import { lessons } from "@/db/schema/lessons";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/courses/:id
 * Fetch a single course with modules and lessons
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const course = await db.query.courses.findFirst({
      where: eq(courses.id, Number(id)),
      with: {
        modules: {
          with: {
            lessons: true,
          },
          orderBy: (modules, { asc }) => [asc(modules.sortOrder)],
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: course });
  } catch (err) {
    console.error("Course fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch course" },
      { status: 500 }
    );
  }
}
