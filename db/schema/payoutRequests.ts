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

export const payoutMethodEnum = pgEnum("payout_method", [
  "UPI",
  "Bank Transfer",
  "PayPal",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "pending",
  "approved",
  "rejected",
]);

export const payoutRequests = pgTable(
  "payout_requests",
  {
    id: serial("id").primaryKey(),
    payoutRef: text("payout_ref").notNull(), // e.g. PAY-501
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    method: payoutMethodEnum("method").notNull(),
    accountDetails: text("account_details").notNull(), // UPI ID / bank details
    status: payoutStatusEnum("status").default("pending").notNull(),
    payoutReference: text("payout_reference"), // UTR / transaction ref on approval
    requestedAt: timestamp("requested_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (table) => ({
    userIdIdx: index("payout_requests_user_id_idx").on(table.userId),
    statusIdx: index("payout_requests_status_idx").on(table.status),
    payoutRefUnique: unique("payout_requests_payout_ref_unique").on(
      table.payoutRef
    ),
  })
);

export const payoutRequestRelations = relations(payoutRequests, ({ one }) => ({
  user: one(users, {
    fields: [payoutRequests.userId],
    references: [users.id],
  }),
}));
