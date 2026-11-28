import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { enrollments } from "@/db/schema/enrollments";
import { courses } from "@/db/schema/courses";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * GET /api/student/courses
 * Get enrolled courses for a student
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const uid = Number(userId);

    const enrolled = await db.query.enrollments.findMany({
      where: eq(enrollments.userId, uid),
      with: {
        course: true,
      },
      orderBy: (enrollmentsTable, { desc }) => [desc(enrollmentsTable.enrolledAt)],
    });

    return NextResponse.json({
      success: true,
      data: enrolled.map((e) => ({
        id: e.course.id,
        title: e.course.title,
        category: e.course.category,
        instructor: e.course.instructor,
        duration: e.course.duration,
        price: e.course.price,
        imageUrl: e.course.imageUrl,
        status: e.status,
        progressPercent: e.progressPercent,
        completedLessons: e.completedLessons,
        totalLessons: e.totalLessons,
        enrolledAt: e.enrolledAt,
      })),
    });
  } catch (err) {
    console.error("Student courses fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch courses" },
      { status: 500 }
    );
  }
}
