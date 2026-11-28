import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { lessons } from "@/db/schema/lessons";
import { courseModules } from "@/db/schema/courseModules";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * POST /api/super-admin/courses/:id/modules/:moduleId/lessons
 * Add a lesson to a module
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; moduleId: string }> }
) {
  try {
    const { id, moduleId } = await params;
    const body = await req.json();
    const { name, duration, description, videoUrl, resources, sortOrder, isPreview } = body;

    if (!name || !duration) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify module exists
    const [module] = await db
      .select()
      .from(courseModules)
      .where(eq(courseModules.id, Number(moduleId)));

    if (!module) {
      return NextResponse.json({ error: "Module not found" }, { status: 404 });
    }

    const [lesson] = await db
      .insert(lessons)
      .values({
        moduleId: Number(moduleId),
        name,
        duration,
        description: description || null,
        videoUrl: videoUrl || null,
        resources: resources || [],
        sortOrder: sortOrder || 0,
        isPreview: isPreview || false,
      })
      .returning();

    return NextResponse.json({ success: true, data: lesson });
  } catch (err) {
    console.error("Lesson create error:", err);
    return NextResponse.json(
      { error: "Failed to create lesson" },
      { status: 500 }
    );
  }
}
