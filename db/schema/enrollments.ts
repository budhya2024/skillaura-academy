import {
  pgTable,
  serial,
  integer,
  timestamp,
  pgEnum,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";
import { courses } from "./courses";

export const enrollmentStatusEnum = pgEnum("enrollment_status", [
  "in-progress",
  "completed",
]);

export const enrollments = pgTable(
  "enrollments",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    progressPercent: integer("progress_percent").default(0).notNull(), // 0-100
    status: enrollmentStatusEnum("status").default("in-progress").notNull(),
    completedLessons: integer("completed_lessons").default(0).notNull(),
    totalLessons: integer("total_lessons").default(0).notNull(),
  },
  (table) => ({
    userIdIdx: index("enrollments_user_id_idx").on(table.userId),
    courseIdIdx: index("enrollments_course_id_idx").on(table.courseId),
    userCourseUnique: unique("enrollments_user_course_unique").on(
      table.userId,
      table.courseId
    ),
  })
);

export const enrollmentRelations = relations(enrollments, ({ one }) => ({
  user: one(users, {
    fields: [enrollments.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [enrollments.courseId],
    references: [courses.id],
  }),
}));
