import {
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { userProfiles } from "./userProfiles";
import { kycRecords } from "./kycRecords";
import { enrollments } from "./enrollments";
import { commissions } from "./commissions";
import { payoutRequests } from "./payoutRequests";
import { downlineLinks } from "./downlineLinks";
import { contactInquiries } from "./contactInquiries";

export const userRoleEnum = pgEnum("user_role", ["student", "super_admin"]);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    memberId: text("member_id").notNull().unique(), // e.g. SKA-ROOT88
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").default("student").notNull(),
    sponsorId: text("sponsor_id"), // self-referential FK to users.member_id
    phone: text("phone"),
    avatarUrl: text("avatar_url"),
    isActive: boolean("is_active").default(true).notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    sponsorIdIdx: index("users_sponsor_id_idx").on(table.sponsorId),
    roleIdx: index("users_role_idx").on(table.role),
  })
);

export const userRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId],
  }),
  kycRecord: one(kycRecords, {
    fields: [users.id],
    references: [kycRecords.userId],
  }),
  enrollments: many(enrollments),
  commissionsEarned: many(commissions, { relationName: "earner" }),
  commissionsGenerated: many(commissions, {
    relationName: "generator",
  }),
  payoutRequests: many(payoutRequests),
  contactInquiries: many(contactInquiries),
  // Self-referential network: who sponsored this user
  sponsor: one(users, {
    fields: [users.sponsorId],
    references: [users.memberId],
    relationName: "sponsorship",
  }),
  // Downline links where this user is the sponsor
  downlineAsSponsor: many(downlineLinks, {
    relationName: "sponsorLink",
  }),
  // Downline links where this user is the downline member
  downlineAsMember: many(downlineLinks, {
    relationName: "memberLink",
  }),
}));
