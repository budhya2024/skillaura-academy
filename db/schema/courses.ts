import {
  pgTable,
  serial,
  text,
  numeric,
  timestamp,
  boolean,
 
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { courseModules } from "./courseModules";
import { enrollments } from "./enrollments";
import { commissions } from "./commissions";

export const courses = pgTable(
  "courses",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    category: text("category").notNull(), // Business & Sales, Video Editing, etc.
    instructor: text("instructor").notNull(),
    duration: text("duration").notNull(), // e.g. "70 Hours"
    price: numeric("price", { precision: 10, scale: 2 }),
    imageUrl: text("image_url"),
    description: text("description"),
    isPublished: boolean("is_published").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    categoryIdx: index("courses_category_idx").on(table.category),
    publishedIdx: index("courses_is_published_idx").on(table.isPublished),
  })
);

export const courseRelations = relations(courses, ({ many }) => ({
  modules: many(courseModules),
  enrollments: many(enrollments),
  commissions: many(commissions),
}));
