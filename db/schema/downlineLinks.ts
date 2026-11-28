import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
 
  index,
  unique,
  foreignKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";

export const downlineLinks = pgTable(
  "downline_links",
  {
    id: serial("id").primaryKey(),
    sponsorMemberId: text("sponsor_member_id")
      .notNull()
      .references(() => users.memberId, { onDelete: "cascade" }),
    downlineMemberId: text("downline_member_id")
      .notNull()
      .references(() => users.memberId, { onDelete: "cascade" }),
    leg: text("leg").notNull(), // 'left' | 'right'
    level: integer("level").notNull(), // distance from root sponsor
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    sponsorIdx: index("downline_links_sponsor_idx").on(table.sponsorMemberId),
    memberIdx: index("downline_links_member_idx").on(table.downlineMemberId),
    legIdx: index("downline_links_leg_idx").on(table.leg),
    uniquePair: unique("downline_links_sponsor_member_unique").on(
      table.sponsorMemberId,
      table.downlineMemberId
    ),
  })
);

export const downlineLinkRelations = relations(downlineLinks, ({ one }) => ({
  sponsor: one(users, {
    fields: [downlineLinks.sponsorMemberId],
    references: [users.memberId],
    relationName: "sponsorLink",
  }),
  member: one(users, {
    fields: [downlineLinks.downlineMemberId],
    references: [users.memberId],
    relationName: "memberLink",
  }),
}));
