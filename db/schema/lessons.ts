import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  jsonb,
 
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { courseModules } from "./courseModules";

export const lessons = pgTable(
  "lessons",
  {
    id: serial("id").primaryKey(),
    moduleId: integer("module_id")
      .notNull()
      .references(() => courseModules.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    duration: text("duration").notNull(),
    description: text("description"),
    videoUrl: text("video_url"),
    // resources: [{ name: string; size: string }]
    resources: jsonb("resources").$type<
      { name: string; size: string }[]
    >().default([]),
    sortOrder: integer("sort_order").default(0).notNull(),
    isPreview: boolean("is_preview").default(false).notNull(),
  },
  (table) => ({
    moduleIdIdx: index("lessons_module_id_idx").on(table.moduleId),
  })
);

export const lessonRelations = relations(lessons, ({ one }) => ({
  module: one(courseModules, {
    fields: [lessons.moduleId],
    references: [courseModules.id],
  }),
}));
