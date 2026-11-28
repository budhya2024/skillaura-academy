import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  timestamp,
  pgEnum,
 
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";

export const affiliateRankEnum = pgEnum("affiliate_rank", [
  "Crown Ambassador",
  "Diamond Leader",
  "Platinum Partner",
  "Gold Associate",
  "Silver Member",
  "Bronze Starter",
]);

export const legPositionEnum = pgEnum("leg_position", ["root", "left", "right"]);

export const userProfiles = pgTable(
  "user_profiles",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Public display ID (e.g. SKA-1045) - can differ from member_id login id
    studentId: text("student_id").notNull(),
    // Affiliate / network stats
    rank: affiliateRankEnum("rank").default("Bronze Starter").notNull(),
    legPosition: legPositionEnum("leg_position").default("left").notNull(),
    level: integer("level").default(0).notNull(),
    packageEnrolled: text("package_enrolled"),
    packagePrice: numeric("package_price", { precision: 10, scale: 2 }),
    personalActiveSales: integer("personal_active_sales").default(0).notNull(),
    directReferrals: integer("direct_referrals").default(0).notNull(),
    totalEarnings: numeric("total_earnings", { precision: 12, scale: 2 })
      .default("0")
      .notNull(),
    walletBalance: numeric("wallet_balance", { precision: 12, scale: 2 })
      .default("0")
      .notNull(),
    // Contact / address
    phone: text("phone"),
    address: text("address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    studentIdIdx: index("user_profiles_student_id_idx").on(table.studentId),
    rankIdx: index("user_profiles_rank_idx").on(table.rank),
    userIdUnique: unique("user_profiles_user_id_unique").on(table.userId),
  })
);

export const userProfileRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));
