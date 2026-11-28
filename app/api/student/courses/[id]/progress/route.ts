import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { enrollments } from "@/db/schema/enrollments";
import { and, eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * PATCH /api/student/courses/:id/progress
 * Update lesson progress for an enrollment
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const body = await req.json();
    const { completedLessons, totalLessons } = body;

    const progressPercent = totalLessons > 0
      ? Math.round((Number(completedLessons) / Number(totalLessons)) * 100)
      : 0;

    const [updated] = await db
      .update(enrollments)
      .set({
        completedLessons: Number(completedLessons),
        totalLessons: Number(totalLessons),
        progressPercent,
        status: progressPercent >= 100 ? "completed" : "in-progress",
      })
      .where(and(eq(enrollments.id, Number(id)), eq(enrollments.userId, Number(userId))))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error("Progress update error:", err);
    return NextResponse.json(
      { error: "Failed to update progress" },
      { status: 500 }
    );
  }
}
