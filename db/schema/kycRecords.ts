import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  pgEnum,
 
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";

export const kycStatusEnum = pgEnum("kyc_status", [
  "pending",
  "verified",
  "rejected",
]);

export const kycDocTypeEnum = pgEnum("kyc_doc_type", [
  "Aadhaar Card",
  "PAN Card",
  "Voter ID",
  "Passport",
]);

export const kycRecords = pgTable(
  "kyc_records",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: text("student_id").notNull(), // e.g. SKA-1045
    docType: kycDocTypeEnum("doc_type").notNull(),
    docNumber: text("doc_number").notNull(),
    frontDocUrl: text("front_doc_url").notNull(),
    backDocUrl: text("back_doc_url"),
    status: kycStatusEnum("status").default("pending").notNull(),
    submittedDate: timestamp("submitted_date", { withTimezone: true })
      .defaultNow()
      .notNull(),
    reviewedDate: timestamp("reviewed_date", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    // Banking / payout details (used when KYC is verified)
    bankName: text("bank_name"),
    accountNumber: text("account_number"),
    ifscCode: text("ifsc_code"),
    upiId: text("upi_id"),
    accountHolderName: text("account_holder_name"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    studentIdIdx: index("kyc_records_student_id_idx").on(table.studentId),
    statusIdx: index("kyc_records_status_idx").on(table.status),
    userIdUnique: unique("kyc_records_user_id_unique").on(table.userId),
  })
);

export const kycRecordRelations = relations(kycRecords, ({ one }) => ({
  user: one(users, {
    fields: [kycRecords.userId],
    references: [users.id],
  }),
}));
