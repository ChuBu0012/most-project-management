import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { desc, sql } from "drizzle-orm";

export const projectStatusEnum = pgEnum("project_status", [
  "idea",
  "building",
  "maintenance",
  "paused",
  "archived",
]);

export const projectPriorityEnum = pgEnum("project_priority", ["p0", "p1", "p2"]);

export const projectLinkKindEnum = pgEnum("project_link_kind", [
  "repo",
  "web",
  "docs",
  "design",
  "other",
]);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    status: projectStatusEnum("status").notNull().default("building"),
    priority: projectPriorityEnum("priority").notNull().default("p1"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    isPinned: boolean("is_pinned").notNull().default(false),
    handoffNote: text("handoff_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("projects_pinned_updated_idx").on(desc(table.isPinned), desc(table.updatedAt)),
    index("projects_status_idx").on(table.status),
  ],
);

export const projectActions = pgTable(
  "project_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    isDone: boolean("is_done").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("project_actions_project_pos_idx").on(table.projectId, table.position)],
);

export const projectLinks = pgTable(
  "project_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    url: text("url").notNull(),
    kind: projectLinkKindEnum("kind").notNull().default("other"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("project_links_project_pos_idx").on(table.projectId, table.position)],
);
