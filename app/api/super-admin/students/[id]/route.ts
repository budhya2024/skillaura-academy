import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * PATCH /api/super-admin/students/:id
 * Update student status, rank, or package
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { isActive, rank, packageEnrolled, packagePrice } = body;

    const updates: any = {};
    if (isActive !== undefined) updates.isActive = isActive;

    if (Object.keys(updates).length > 0) {
      await db.update(users).set(updates).where(eq(users.id, Number(id)));
    }

    // Update profile fields
    const profileUpdates: any = {};
    if (rank !== undefined) profileUpdates.rank = rank;
    if (packageEnrolled !== undefined) profileUpdates.packageEnrolled = packageEnrolled;
    if (packagePrice !== undefined) profileUpdates.packagePrice = packagePrice;

    if (Object.keys(profileUpdates).length > 0) {
      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, Number(id)));
      if (profile) {
        await db
          .update(userProfiles)
          .set(profileUpdates)
          .where(eq(userProfiles.userId, Number(id)));
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Student update error:", err);
    return NextResponse.json(
      { error: "Failed to update student" },
      { status: 500 }
    );
  }
}
