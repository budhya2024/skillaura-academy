import {
  pgTable,
  serial,
  text,
  jsonb,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";

export const cmsBlocks = pgTable(
  "cms_blocks",
  {
    id: serial("id").primaryKey(),
    blockKey: text("block_key").notNull(), // hero_slides, counter_metrics, about_section, faqs, testimonials, contact_info, announcement, promo_voucher
    blockValue: jsonb("block_value").notNull().default({}),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    blockKeyUnique: unique("cms_blocks_block_key_unique").on(table.blockKey),
    blockKeyIdx: index("cms_blocks_block_key_idx").on(table.blockKey),
  })
);
