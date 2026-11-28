import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";

export const inquiryStatusEnum = pgEnum("inquiry_status", ["unread", "read"]);

export const contactInquiries = pgTable(
  "contact_inquiries",
  {
    id: serial("id").primaryKey(),
    inquiryId: text("inquiry_id").notNull().unique(), // e.g. inq-101
    name: text("name").notNull(),
    email: text("email").notNull(),
    mobile: text("mobile").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: inquiryStatusEnum("status").default("unread").notNull(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }), // null if submitted by public visitor
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    statusIdx: index("contact_inquiries_status_idx").on(table.status),
    emailIdx: index("contact_inquiries_email_idx").on(table.email),
  })
);

export const contactInquiryRelations = relations(contactInquiries, ({ one }) => ({
  user: one(users, {
    fields: [contactInquiries.userId],
    references: [users.id],
  }),
}));
