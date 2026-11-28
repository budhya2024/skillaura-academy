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
import { courses } from "./courses";

export const commissionStatusEnum = pgEnum("commission_status", [
  "credited",
  "pending",
  "processing",
]);

export const commissions = pgTable(
  "commissions",
  {
    id: serial("id").primaryKey(),
    transactionId: text("transaction_id").notNull(), // e.g. ACT-9812
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }), // earner
    fromMemberId: text("from_member_id").notNull(), // who triggered the sale
    tierType: text("tier_type").notNull(), // e.g. "Direct Active Sale (65%)"
    courseId: integer("course_id").references(() => courses.id, {
      onDelete: "set null",
    }),
    coursePrice: numeric("course_price", { precision: 10, scale: 2 }),
    commissionAmount: numeric("commission_amount", {
      precision: 12,
      scale: 2,
    }).notNull(),
    bvAmount: numeric("bv_amount", { precision: 10, scale: 2 }),
    status: commissionStatusEnum("status").default("credited").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("commissions_user_id_idx").on(table.userId),
    fromMemberIdIdx: index("commissions_from_member_id_idx").on(
      table.fromMemberId
    ),
    statusIdx: index("commissions_status_idx").on(table.status),
    transactionIdUnique: unique("commissions_transaction_id_unique").on(
      table.transactionId
    ),
  })
);

export const commissionRelations = relations(commissions, ({ one }) => ({
  earner: one(users, {
    fields: [commissions.userId],
    references: [users.id],
    relationName: "earner",
  }),
  course: one(courses, {
    fields: [commissions.courseId],
    references: [courses.id],
  }),
}));
