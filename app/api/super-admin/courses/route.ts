import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { courses } from "@/db/schema/courses";

export const runtime = "nodejs";

/**
 * POST /api/super-admin/courses
 * Create a new course
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, category, instructor, duration, price, imageUrl, description, isPublished } = body;

    if (!title || !category || !instructor || !duration) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const [course] = await db
      .insert(courses)
      .values({
        title,
        category,
        instructor,
        duration,
        price: price ? price.toString() : null,
        imageUrl: imageUrl || null,
        description: description || null,
        isPublished: isPublished !== false,
      })
      .returning();

    return NextResponse.json({ success: true, data: course });
  } catch (err) {
    console.error("Course create error:", err);
    return NextResponse.json(
      { error: "Failed to create course" },
      { status: 500 }
    );
  }
}
