import { and, eq, desc } from "drizzle-orm";
import { sign, verify, type JwtPayload } from "jsonwebtoken";
import { compare, hash } from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "@/db/client";
import { users } from "@/db/schema/users";
import { userProfiles } from "@/db/schema/userProfiles";
import { otpCodes } from "@/db/schema/otpCodes";

const JWT_SECRET = process.env.AUTH_SECRET!;
const JWT_EXPIRES_IN = "7d";
const COOKIE_NAME = "skillaura_session";

export type UserRole = "student" | "super_admin";

export interface SessionUser {
  id: number;
  memberId: string;
  email: string;
  role: UserRole;
  sponsorId?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  emailVerified: boolean;
}

/**
 * Hash a plain-text password with bcrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12);
}

/**
 * Compare a plain-text password against a bcrypt hash.
 */
export async function verifyPassword(
  plain: string,
  hashed: string
): Promise<boolean> {
  return compare(plain, hashed);
}

/**
 * Sign a JWT session token.
 */
export function signToken(payload: {
  userId: number;
  memberId: string;
  email: string;
  role: UserRole;
}): string {
  return sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify and decode a JWT session token.
 */
export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = verify(token, JWT_SECRET) as JwtPayload & {
      userId: number;
      memberId: string;
      email: string;
      role: UserRole;
      isActive?: boolean;
      emailVerified?: boolean;
    };
    return {
      id: decoded.userId,
      memberId: decoded.memberId,
      email: decoded.email,
      role: decoded.role,
      isActive: decoded.isActive ?? true,
      emailVerified: decoded.emailVerified ?? false,
    };
  } catch {
    return null;
  }
}

/**
 * Get the current session user from the request cookies (Server Components).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Set the session cookie (Server Components / API Routes).
 */
export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });
}

/**
 * Clear the session cookie.
 */
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}

/**
 * Generate a unique member ID (e.g., SKA-1001).
 */
export async function generateMemberId(): Promise<string> {
  const lastUser = await db
    .select()
    .from(users)
    .orderBy(desc(users.id))
    .limit(1);

  const nextNumber = lastUser[0]
    ? Number(lastUser[0].memberId.replace("SKA-", "")) + 1
    : 1001;
  return `SKA-${nextNumber}`;
}

/**
 * Fetch full user profile by user ID (joins users + user_profiles).
 */
export async function getUserProfileById(userId: number) {
  return db.query.users.findFirst({
    where: eq(users.id, userId),
    with: {
      profile: true,
    },
  });
}

/**
 * Fetch full user profile by member ID.
 */
export async function getUserProfileByMemberId(memberId: string) {
  return db.query.users.findFirst({
    where: eq(users.memberId, memberId),
    with: {
      profile: true,
    },
  });
}

/**
 * Find user by email or member ID for login lookup.
 */
export async function findUserByEmailOrMemberId(identifier: string) {
  return db.query.users.findFirst({
    where: (u, { or }) =>
      or(eq(u.email, identifier), eq(u.memberId, identifier)),
    with: {
      profile: true,
    },
  });
}

/**
 * Generate a 6-digit OTP.
 */
export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Store an OTP code for a user (expires in 10 minutes).
 */
export async function storeOtpCode(
  userId: number,
  email: string,
  code: string
): Promise<void> {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min
  await db.insert(otpCodes).values({
    userId,
    email,
    code,
    used: false,
    expiresAt,
  });
}

/**
 * Verify an OTP code for a user. Returns true if valid and unused.
 */
export async function verifyOtpCode(
  userId: number,
  email: string,
  code: string
): Promise<boolean> {
  const [otp] = await db
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.userId, userId),
        eq(otpCodes.email, email),
        eq(otpCodes.code, code),
        eq(otpCodes.used, false)
      )
    )
    .orderBy(desc(otpCodes.id))
    .limit(1);

  if (!otp) return false;
  if (new Date(otp.expiresAt) < new Date()) return false;

  // Mark as used
  await db.update(otpCodes).set({ used: true }).where(eq(otpCodes.id, otp.id));
  return true;
}
