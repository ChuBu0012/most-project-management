import { z } from "zod";
import { normalizeSafeUrl } from "./url-normalizer";

export const PROJECT_STATUSES = [
  "idea",
  "building",
  "maintenance",
  "paused",
  "archived",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_PRIORITIES = ["p0", "p1", "p2"] as const;
export type ProjectPriority = (typeof PROJECT_PRIORITIES)[number];

export const LINK_KINDS = ["repo", "web", "docs", "design", "other"] as const;
export type ProjectLinkKind = (typeof LINK_KINDS)[number];

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .transform((val, ctx) => {
    const normalized = normalizeSafeUrl(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL must be a valid http(s) URL or git@ SSH URL",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const linkInputSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(80),
  url: safeUrlSchema,
  kind: z.enum(LINK_KINDS).default("other"),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(120),
  description: z.string().trim().max(500).default(""),
  status: z.enum(PROJECT_STATUSES).default("building"),
  priority: z.enum(PROJECT_PRIORITIES).default("p1"),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
  isPinned: z.boolean().default(false),
  handoffNote: z.string().max(10000).default(""),
  links: z.array(linkInputSchema).max(20).default([]),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  priority: z.enum(PROJECT_PRIORITIES).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).optional(),
  isPinned: z.boolean().optional(),
  handoffNote: z.string().max(10000).optional(),
});

export const bulkCreateProjectsSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        url: safeUrlSchema,
        label: z.string().trim().min(1).max(80),
        kind: z.enum(LINK_KINDS).default("repo"),
        status: z.enum(PROJECT_STATUSES).default("building"),
        priority: z.enum(PROJECT_PRIORITIES).default("p1"),
        tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
      }),
    )
    .min(1, "Select at least one item")
    .max(50),
});

export const createActionSchema = z.object({
  title: z.string().trim().min(1, "Action title is required").max(200),
});

export const updateActionSchema = z.object({
  actionId: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  isDone: z.boolean().optional(),
  direction: z.enum(["up", "down"]).optional(),
});

export const deleteActionSchema = z.object({
  actionId: z.string().uuid(),
});

export const updateLinkSchema = z.object({
  linkId: z.string().uuid(),
  label: z.string().trim().min(1).max(80).optional(),
  url: safeUrlSchema.optional(),
  kind: z.enum(LINK_KINDS).optional(),
});

export const deleteLinkSchema = z.object({
  linkId: z.string().uuid(),
});

export interface ProjectActionDTO {
  id: string;
  projectId: string;
  title: string;
  isDone: boolean;
  position: number;
}

export interface ProjectLinkDTO {
  id: string;
  projectId: string;
  label: string;
  url: string;
  kind: ProjectLinkKind;
  position: number;
}

export interface ProjectDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  tags: string[];
  isPinned: boolean;
  handoffNote: string;
  createdAt: string;
  updatedAt: string;
  actions: ProjectActionDTO[];
  links: ProjectLinkDTO[];
}
