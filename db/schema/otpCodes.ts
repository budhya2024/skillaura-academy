import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";

export const otpCodes = pgTable(
  "otp_codes",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: text("code").notNull(), // 6-digit OTP
    email: text("email").notNull(),
    used: boolean("used").default(false).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("otp_codes_user_id_idx").on(table.userId),
    emailIdx: index("otp_codes_email_idx").on(table.email),
    expiresAtIdx: index("otp_codes_expires_at_idx").on(table.expiresAt),
  })
);

export const otpCodeRelations = {
  // no relations needed for queries, but keeping export pattern consistent
} as const;
