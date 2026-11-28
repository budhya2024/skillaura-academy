import {
  pgTable,
  serial,
  text,
  integer,
 
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { courses } from "./courses";
import { lessons } from "./lessons";

export const courseModules = pgTable(
  "course_modules",
  {
    id: serial("id").primaryKey(),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    duration: text("duration").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => ({
    courseIdIdx: index("course_modules_course_id_idx").on(table.courseId),
  })
);

export const courseModuleRelations = relations(courseModules, ({ one, many }) => ({
  course: one(courses, {
    fields: [courseModules.courseId],
    references: [courses.id],
  }),
  lessons: many(lessons),
}));
