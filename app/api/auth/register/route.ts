import { NextResponse } from "next/server";
import { hashPassword, generateMemberId, generateOtp, storeOtpCode } from "@/lib/auth";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { downlineLinks } from "@/db/schema/downlineLinks";
import { eq, and } from "drizzle-orm";
import { db } from "@/db/client";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      phone,
      password,
      sponsorId = "SKA-ROOT88",
    } = body;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Full name is required" },
        { status: 400 }
      );
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid email is required" },
        { status: 400 }
      );
    }
    if (!phone || phone.length < 10) {
      return NextResponse.json(
        { error: "Valid phone number is required" },
        { status: 400 }
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (existingEmail.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    // Verify sponsor exists if provided and determine leg vacancy
    let sponsorUserId: number | null = null;
    let sponsorMemberId: string | null = null;
    let legPosition: "left" | "right" | "root" = "root";
    let level = 0;

    if (sponsorId && sponsorId !== "SKA-ROOT88") {
      const [sponsor] = await db
        .select()
        .from(users)
        .where(eq(users.memberId, sponsorId))
        .limit(1);

      if (!sponsor) {
        return NextResponse.json(
          { error: "Invalid sponsor/referral ID" },
          { status: 400 }
        );
      }

      sponsorUserId = sponsor.id;
      sponsorMemberId = sponsor.memberId;

      // Check which legs are already taken for this sponsor
      const [leftTaken] = await db
        .select()
        .from(downlineLinks)
        .where(
          and(
            eq(downlineLinks.sponsorMemberId, sponsor.memberId),
            eq(downlineLinks.leg, "left")
          )
        )
        .limit(1);

      const [rightTaken] = await db
        .select()
        .from(downlineLinks)
        .where(
          and(
            eq(downlineLinks.sponsorMemberId, sponsor.memberId),
            eq(downlineLinks.leg, "right")
          )
        )
        .limit(1);

      // Assign first available leg
      if (!leftTaken) {
        legPosition = "left";
      } else if (!rightTaken) {
        legPosition = "right";
      } else {
        return NextResponse.json(
          { error: "Sponsor's binary tree legs are both full. Please choose another sponsor." },
          { status: 400 }
        );
      }

      level = 1;
    }

    // Generate member ID
    const memberId = await generateMemberId();

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user in a transaction-like flow
    const [newUser] = await db
      .insert(users)
      .values({
        memberId,
        email: email.toLowerCase(),
        passwordHash,
        role: "student",
        sponsorId: sponsorMemberId || null,
        phone,
        isActive: true,
        emailVerified: false,
      })
      .returning();

    // Create user profile
    await db.insert(userProfiles).values({
      userId: newUser.id,
      studentId: memberId,
      rank: "Bronze Starter",
      legPosition,
      level,
      packageEnrolled: null,
      packagePrice: null,
      personalActiveSales: 0,
      directReferrals: 0,
      totalEarnings: "0.00",
      walletBalance: "0.00",
      phone,
      address: null,
    });

    // Create downline link record for binary tree
    if (sponsorMemberId) {
      await db.insert(downlineLinks).values({
        sponsorMemberId,
        downlineMemberId: memberId,
        leg: legPosition,
        level,
      });
    }

    // Generate and store OTP
    const otp = generateOtp();
    await storeOtpCode(newUser.id, email.toLowerCase(), otp);

    // In production, send OTP via email/SMS here.
    // For development, return the OTP so the UI can auto-fill/test.
    const isDev = process.env.NODE_ENV !== "production";

    return NextResponse.json({
      success: true,
      message: "Registration successful. Please verify your OTP.",
      userId: newUser.id,
      memberId,
      email: newUser.email,
      ...(isDev && { otp }), // only exposed in dev
    });
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
