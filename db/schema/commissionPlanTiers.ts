import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export const commissionPlanTiers = pgTable(
  "commission_plan_tiers",
  {
    id: serial("id").primaryKey(),
    tierName: text("tier_name").notNull(), // e.g. "Tier 1: Starter Active"
    name: text("name").notNull(), // e.g. "Direct Enrollment Commission (1 - 5 Sales)"
    salesMin: integer("sales_min").notNull(),
    salesMax: integer("sales_max").notNull(),
    percentage: numeric("percentage", { precision: 5, scale: 2 }).notNull(), // 50, 60, 65, 70
    description: text("description"),
    sampleOnCourse: text("sample_on_course"), // e.g. "₹2,500 on ₹4,999 Course"
    badgeColor: text("badge_color"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    salesRangeIdx: index("commission_plan_tiers_sales_range_idx").on(
      table.salesMin,
      table.salesMax
    ),
  })
);
