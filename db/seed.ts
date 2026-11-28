import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { hash } from "bcryptjs";
import { config } from "dotenv";
import * as schema from "./schema/index";
import {
  users,
  userProfiles,
  courses,
  courseModules,
  lessons,
  kycRecords,
  commissions,
  payoutRequests,
  commissionPlanTiers,
  cmsBlocks,
} from "./schema/index";

config({ path: ".env.local" });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

async function main() {
  console.log("🌱 Starting seed...");

  // Hash a real password for the root admin
  const passwordHash = await hash("password123", 12);
  console.log("🔐 Password hashed for root admin");

  // 1. Create root super admin user
  const rootUserResult: any = await db
    .insert(users)
    .values({
      memberId: "SKA-ROOT88",
      email: "admin@skillauraacademy.in",
      passwordHash,
      role: "super_admin",
      sponsorId: null,
      phone: "+91 91442 88641",
      avatarUrl: "/images/founder.jpeg",
      isActive: true,
      emailVerified: true,
    })
    .returning();
  const rootUser = rootUserResult[0];

  console.log("✅ Root user created:", rootUser.memberId);

  // 2. Root user profile
  await db.insert(userProfiles).values({
    userId: rootUser.id,
    studentId: "SKA-ROOT88",
    rank: "Crown Ambassador",
    legPosition: "root",
    level: 0,
    packageEnrolled: "Business Mastery Pro Enterprise",
    packagePrice: "9999.00",
    personalActiveSales: 118,
    directReferrals: 28,
    totalEarnings: "348500.00",
    walletBalance: "48650.00",
    phone: "+91 91442 88641",
    address: "Skill Aura Academy HQ, MP Nagar Zone-II, Bhopal, MP 462011",
  });

  // 3. KYC record for root
  await db.insert(kycRecords).values({
    userId: rootUser.id,
    studentId: "SKA-ROOT88",
    docType: "Aadhaar Card",
    docNumber: "XXXX-XXXX-8842",
    frontDocUrl:
      "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=600",
    backDocUrl:
      "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=600",
    status: "verified",
    bankName: "HDFC Bank Ltd",
    accountNumber: "50100489123041",
    ifscCode: "HDFC000124",
    upiId: "skillaura@icici",
    accountHolderName: "Aman Singhania",
  });

  // 4. Commission plan tiers
  await db.insert(commissionPlanTiers).values([
    {
      tierName: "Tier 1: Starter Active",
      name: "Direct Enrollment Commission (1 - 5 Sales)",
      salesMin: 1,
      salesMax: 5,
      percentage: "50.00",
      description:
        "Instant commission credited directly on every student you personally enroll",
      sampleOnCourse: "₹2,500 on ₹4,999 Course",
      badgeColor: "bg-blue-600",
      isActive: true,
    },
    {
      tierName: "Tier 2: Pro Active",
      name: "Direct Enrollment Commission (6 - 15 Sales)",
      salesMin: 6,
      salesMax: 15,
      percentage: "60.00",
      description:
        "Accelerated active commission after achieving your first 5 direct personal sales",
      sampleOnCourse: "₹3,000 on ₹4,999 Course",
      badgeColor: "bg-teal-600",
      isActive: true,
    },
    {
      tierName: "Tier 3: Elite Active",
      name: "Direct Enrollment Commission (16 - 25 Sales)",
      salesMin: 16,
      salesMax: 25,
      percentage: "65.00",
      description:
        "Highest tier direct active earnings for verified direct student enrollment champions",
      sampleOnCourse: "₹3,250 on ₹4,999 Course",
      badgeColor: "bg-[#116E63]",
      isActive: true,
    },
    {
      tierName: "Tier 4: Master Active Closer",
      name: "Direct Enrollment Commission (26+ Sales)",
      salesMin: 26,
      salesMax: 100000,
      percentage: "70.00",
      description:
        "Maximum direct active commission rate on every course package sold by you",
      sampleOnCourse: "₹3,500 on ₹4,999 Course",
      badgeColor: "bg-[#FDA31B]",
      isActive: true,
    },
  ]);

  console.log("✅ Commission plan tiers seeded");

  // 5. CMS blocks
  await db.insert(cmsBlocks).values([
    {
      blockKey: "promo_voucher",
      blockValue: {
        couponCode: "SKILL50",
        discountPercent: 50,
        active: true,
        description:
          "Flat 50% Off on all practical masterclasses for early enrolled students.",
      },
    },
    {
      blockKey: "announcement",
      blockValue: {
        active: false,
        headline:
          "🔥 Special Launch Offer: Earn up to 70% Direct Commission on All Student Enrollments — Start Learning Today!",
        actionText: "ENROLL NOW",
        actionHref: "/#courses",
      },
    },
  ]);

  console.log("✅ CMS blocks seeded");

  // 6. Sample courses
  const courseResult: any = await db
    .insert(courses)
    .values({
      title: "Business Mastery & High-Ticket Closing",
      category: "Business & Sales",
      instructor: "SkillAura Master Team",
      duration: "70 Hours",
      price: "4999.00",
      imageUrl: "/images/course2.jpg",
      description: "Master psychological selling and high-ticket closing.",
      isPublished: true,
    })
    .returning();
  const course1 = courseResult[0];

  const moduleResult: any = await db
    .insert(courseModules)
    .values({
      courseId: course1.id,
      title: "Module 1: Psychological Selling Fundamentals",
      duration: "12 Hours",
      sortOrder: 1,
    })
    .returning();
  const module1 = moduleResult[0];

  await db.insert(lessons).values([
    {
      moduleId: module1.id,
      name: "The Psychology of Buying Decisions",
      duration: "45 mins",
      description:
        "Understand core buyer emotions, subconscious friction points, and value perception.",
      resources: [{ name: "Buyer-Psychology-Guide.pdf", size: "2.4 MB" }],
      sortOrder: 1,
      isPreview: false,
    },
  ]);

  console.log("✅ Sample course seeded");

  // 7. Sample commission
  await db.insert(commissions).values({
    transactionId: "TXN-20260421-01",
    userId: rootUser.id,
    fromMemberId: "SKA-ROOT88",
    tierType: "Direct Active Sale (65%)",
    courseId: course1.id,
    coursePrice: "4999.00",
    commissionAmount: "3250.00",
    bvAmount: "500.00",
    status: "credited",
  });

  console.log("✅ Sample commission seeded");

  // 8. Sample payout request
  await db.insert(payoutRequests).values({
    payoutRef: "PAY-501",
    userId: rootUser.id,
    amount: "25000.00",
    method: "UPI",
    accountDetails: "skillaura@icici",
    status: "pending",
  });

  console.log("✅ Sample payout request seeded");

  console.log("🎉 Seed completed successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
