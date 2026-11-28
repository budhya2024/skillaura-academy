import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { courses } from "@/db/schema/courses";
import { courseModules } from "@/db/schema/courseModules";
import { lessons } from "@/db/schema/lessons";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/courses
 * List published courses (public catalog)
 */
export async function GET() {
  try {
    const allCourses = await db.query.courses.findMany({
      where: eq(courses.isPublished, true),
      with: {
        modules: {
          with: {
            lessons: true,
          },
          orderBy: (modules, { asc }) => [asc(modules.sortOrder)],
        },
      },
      orderBy: (coursesTable, { desc }) => [desc(coursesTable.createdAt)],
    });

    return NextResponse.json({ success: true, data: allCourses });
  } catch (err) {
    console.error("Courses fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch courses" },
      { status: 500 }
    );
  }
}
