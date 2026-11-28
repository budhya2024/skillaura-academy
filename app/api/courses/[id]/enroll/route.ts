import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { courses } from "@/db/schema/courses";
import { enrollments } from "@/db/schema/enrollments";
import { lessons } from "@/db/schema/lessons";
import { courseModules } from "@/db/schema/courseModules";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { commissions } from "@/db/schema/commissions";
import { eq, and, count } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * POST /api/courses/:id/enroll
 * Enroll authenticated student in a course and trigger sponsor commission
 */
export async function POST(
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

    const uid = Number(userId);
    const courseId = Number(id);

    // Check course exists and is published
    const [course] = await db
      .select()
      .from(courses)
      .where(eq(courses.id, courseId));

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (!course.isPublished) {
      return NextResponse.json({ error: "Course is not published" }, { status: 400 });
    }

    // Check if already enrolled
    const [existing] = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.userId, uid), eq(enrollments.courseId, courseId)));

    if (existing) {
      return NextResponse.json(
        { error: "Already enrolled in this course" },
        { status: 409 }
      );
    }

    // Count total lessons for the course
    const lessonsResult = await db
      .select({ count: count() })
      .from(lessons)
      .innerJoin(courseModules, eq(lessons.moduleId, courseModules.id))
      .where(eq(courseModules.courseId, courseId));

    // Create enrollment
    const [enrollment] = await db
      .insert(enrollments)
      .values({
        userId: uid,
        courseId,
        enrolledAt: new Date(),
        progressPercent: 0,
        status: "in-progress",
        completedLessons: 0,
        totalLessons: lessonsResult[0]?.count || 0,
      })
      .returning();

    // === COMMISSION TRIGGER ===
    // Find the student's sponsor
    const [student] = await db
      .select()
      .from(users)
      .where(eq(users.id, uid));

    if (student && student.sponsorId) {
      const [sponsor] = await db
        .select()
        .from(users)
        .where(eq(users.memberId, student.sponsorId));

      if (sponsor) {
        // Get sponsor's profile for tier calculation
        const [sponsorProfile] = await db
          .select()
          .from(userProfiles)
          .where(eq(userProfiles.userId, sponsor.id));

        const currentDirectSales = sponsorProfile?.personalActiveSales || 0;
        const coursePrice = Number(course.price || 0);

        // Determine commission tier based on sponsor's direct sales count
        let commissionPercentage = 50;
        if (currentDirectSales >= 26) commissionPercentage = 70;
        else if (currentDirectSales >= 16) commissionPercentage = 65;
        else if (currentDirectSales >= 6) commissionPercentage = 60;
        else commissionPercentage = 50;

        const commissionAmount = Math.round((coursePrice * commissionPercentage) / 100);
        const bvAmount = Math.round(coursePrice * 0.10); // 10% BV

        const tierLabel =
          commissionPercentage === 70
            ? "Direct Active Sale (70%)"
            : commissionPercentage === 65
              ? "Direct Active Sale (65%)"
              : commissionPercentage === 60
                ? "Direct Active Sale (60%)"
                : "Direct Active Sale (50%)";

        const transactionId = `ACT-${Date.now()}`;

        // Create commission record
        await db.insert(commissions).values({
          transactionId,
          userId: sponsor.id,
          fromMemberId: student.memberId,
          tierType: tierLabel,
          courseId,
          coursePrice: coursePrice.toString(),
          commissionAmount: commissionAmount.toString(),
          bvAmount: bvAmount.toString(),
          status: "credited",
        });

        // Update sponsor profile: earnings, wallet, sales count, referrals
        const newDirectSales = currentDirectSales + 1;
        const newTotalEarnings = Number(sponsorProfile?.totalEarnings || 0) + commissionAmount;
        const newWalletBalance = Number(sponsorProfile?.walletBalance || 0) + commissionAmount;
        const newDirectReferrals = Number(sponsorProfile?.directReferrals || 0) + 1;

        await db
          .update(userProfiles)
          .set({
            personalActiveSales: newDirectSales,
            directReferrals: newDirectReferrals,
            totalEarnings: newTotalEarnings.toString(),
            walletBalance: newWalletBalance.toString(),
          })
          .where(eq(userProfiles.userId, sponsor.id));

        // === MILESTONE BONUS TRIGGER ===
        // Milestone 1: 10 direct personal enrollments = ₹5,000
        // Milestone 2: 25 direct personal enrollments = ₹15,000
        let milestoneBonus = 0;
        let milestoneLabel = "";

        if (newDirectSales === 10) {
          milestoneBonus = 5000;
          milestoneLabel = "Active Milestone 1";
        } else if (newDirectSales === 25) {
          milestoneBonus = 15000;
          milestoneLabel = "Active Milestone 2";
        }

        if (milestoneBonus > 0) {
          const milestoneTxnId = `MILESTONE-${Date.now()}`;
          await db.insert(commissions).values({
            transactionId: milestoneTxnId,
            userId: sponsor.id,
            fromMemberId: student.memberId,
            tierType: milestoneLabel,
            courseId,
            coursePrice: "0",
            commissionAmount: milestoneBonus.toString(),
            bvAmount: "0",
            status: "credited",
          });

          // Add milestone bonus to wallet and total earnings
          await db
            .update(userProfiles)
            .set({
              totalEarnings: (newTotalEarnings + milestoneBonus).toString(),
              walletBalance: (newWalletBalance + milestoneBonus).toString(),
            })
            .where(eq(userProfiles.userId, sponsor.id));
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Enrolled successfully.",
      data: {
        enrollmentId: enrollment.id,
        courseId,
        courseTitle: course.title,
        status: enrollment.status,
        progressPercent: enrollment.progressPercent,
      },
    });
  } catch (err) {
    console.error("Enrollment error:", err);
    return NextResponse.json(
      { error: "Failed to enroll in course" },
      { status: 500 }
    );
  }
}
