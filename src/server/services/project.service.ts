import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import { projectActions, projectLinks, projects } from "@/server/db/schema";
import {
  type ProjectActionDTO,
  type ProjectDTO,
  type ProjectLinkDTO,
  type createProjectSchema,
  type updateProjectSchema,
  type bulkCreateProjectsSchema,
  type linkInputSchema,
  type updateLinkSchema,
  type updateActionSchema,
} from "@/domain/schemas";
import { slugify } from "@/domain/url-normalizer";
import { NotFoundError } from "@/server/http";
import type { z } from "zod";

function mapAction(row: typeof projectActions.$inferSelect): ProjectActionDTO {
  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    isDone: row.isDone,
    position: row.position,
  };
}

function mapLink(row: typeof projectLinks.$inferSelect): ProjectLinkDTO {
  return {
    id: row.id,
    projectId: row.projectId,
    label: row.label,
    url: row.url,
    kind: row.kind,
    position: row.position,
  };
}

function mapProject(
  row: typeof projects.$inferSelect,
  actions: ProjectActionDTO[],
  links: ProjectLinkDTO[],
): ProjectDTO {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    status: row.status,
    priority: row.priority,
    tags: row.tags,
    isPinned: row.isPinned,
    handoffNote: row.handoffNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    actions,
    links,
  };
}

async function generateUniqueSlug(name: string, takenSlugs?: Set<string>): Promise<string> {
  const db = getDb();
  const base = slugify(name);
  const existingRows = await db.select({ slug: projects.slug }).from(projects);
  const used = new Set(existingRows.map((r) => r.slug));
  if (takenSlugs) {
    for (const s of takenSlugs) used.add(s);
  }

  let candidate = base;
  let counter = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  takenSlugs?.add(candidate);
  return candidate;
}

export async function listProjects(): Promise<ProjectDTO[]> {
  const db = getDb();
  const projectRows = await db
    .select()
    .from(projects)
    .orderBy(desc(projects.isPinned), desc(projects.updatedAt));

  if (projectRows.length === 0) return [];

  const ids = projectRows.map((p) => p.id);
  const [actionRows, linkRows] = await Promise.all([
    db
      .select()
      .from(projectActions)
      .where(inArray(projectActions.projectId, ids))
      .orderBy(asc(projectActions.position), asc(projectActions.createdAt)),
    db
      .select()
      .from(projectLinks)
      .where(inArray(projectLinks.projectId, ids))
      .orderBy(asc(projectLinks.position), asc(projectLinks.createdAt)),
  ]);

  const actionsByProject = new Map<string, ProjectActionDTO[]>();
  for (const row of actionRows) {
    const list = actionsByProject.get(row.projectId) ?? [];
    list.push(mapAction(row));
    actionsByProject.set(row.projectId, list);
  }

  const linksByProject = new Map<string, ProjectLinkDTO[]>();
  for (const row of linkRows) {
    const list = linksByProject.get(row.projectId) ?? [];
    list.push(mapLink(row));
    linksByProject.set(row.projectId, list);
  }

  return projectRows.map((p) =>
    mapProject(p, actionsByProject.get(p.id) ?? [], linksByProject.get(p.id) ?? []),
  );
}

export async function createProject(
  input: z.infer<typeof createProjectSchema>,
): Promise<ProjectDTO> {
  const db = getDb();
  const slug = await generateUniqueSlug(input.name);

  const [created] = await db
    .insert(projects)
    .values({
      name: input.name,
      slug,
      description: input.description,
      status: input.status,
      priority: input.priority,
      tags: input.tags,
      isPinned: input.isPinned,
      handoffNote: input.handoffNote,
    })
    .returning();

  let links: ProjectLinkDTO[] = [];
  if (input.links.length > 0) {
    const insertedLinks = await db
      .insert(projectLinks)
      .values(
        input.links.map((l, idx) => ({
          projectId: created.id,
          label: l.label,
          url: l.url,
          kind: l.kind,
          position: idx,
        })),
      )
      .returning();
    links = insertedLinks.map(mapLink);
  }

  return mapProject(created, [], links);
}

export async function bulkCreateProjects(
  input: z.infer<typeof bulkCreateProjectsSchema>,
): Promise<ProjectDTO[]> {
  const db = getDb();
  const takenSlugs = new Set<string>();
  const createdProjects: ProjectDTO[] = [];

  for (const item of input.items) {
    const slug = await generateUniqueSlug(item.name, takenSlugs);
    const [created] = await db
      .insert(projects)
      .values({
        name: item.name,
        slug,
        status: item.status,
        priority: item.priority,
        tags: item.tags,
      })
      .returning();

    const [insertedLink] = await db
      .insert(projectLinks)
      .values({
        projectId: created.id,
        label: item.label,
        url: item.url,
        kind: item.kind,
        position: 0,
      })
      .returning();

    createdProjects.push(mapProject(created, [], [mapLink(insertedLink)]));
  }

  return createdProjects;
}

export async function updateProject(
  projectId: string,
  input: z.infer<typeof updateProjectSchema>,
): Promise<ProjectDTO> {
  const db = getDb();
  const [updated] = await db
    .update(projects)
    .set({
      ...input,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId))
    .returning();

  if (!updated) throw new NotFoundError("Project not found");

  const [actionRows, linkRows] = await Promise.all([
    db
      .select()
      .from(projectActions)
      .where(eq(projectActions.projectId, projectId))
      .orderBy(asc(projectActions.position), asc(projectActions.createdAt)),
    db
      .select()
      .from(projectLinks)
      .where(eq(projectLinks.projectId, projectId))
      .orderBy(asc(projectLinks.position), asc(projectLinks.createdAt)),
  ]);

  return mapProject(updated, actionRows.map(mapAction), linkRows.map(mapLink));
}

export async function deleteProject(projectId: string): Promise<void> {
  const db = getDb();
  const deleted = await db
    .delete(projects)
    .where(eq(projects.id, projectId))
    .returning({ id: projects.id });
  if (deleted.length === 0) throw new NotFoundError("Project not found");
}

async function touchProject(projectId: string): Promise<void> {
  const db = getDb();
  const updated = await db
    .update(projects)
    .set({ updatedAt: new Date() })
    .where(eq(projects.id, projectId))
    .returning({ id: projects.id });
  if (updated.length === 0) throw new NotFoundError("Project not found");
}

export async function createAction(projectId: string, title: string): Promise<ProjectActionDTO> {
  const db = getDb();
  await touchProject(projectId);
  const existing = await db
    .select({ position: projectActions.position })
    .from(projectActions)
    .where(eq(projectActions.projectId, projectId));
  const nextPos = existing.length > 0 ? Math.max(...existing.map((a) => a.position)) + 1 : 0;

  const [created] = await db
    .insert(projectActions)
    .values({ projectId, title, position: nextPos })
    .returning();
  return mapAction(created);
}

export async function updateAction(
  projectId: string,
  input: z.infer<typeof updateActionSchema>,
): Promise<ProjectActionDTO[]> {
  const db = getDb();
  await touchProject(projectId);

  if (input.direction) {
    const items = await db
      .select()
      .from(projectActions)
      .where(eq(projectActions.projectId, projectId))
      .orderBy(asc(projectActions.position), asc(projectActions.createdAt));

    const idx = items.findIndex((a) => a.id === input.actionId);
    if (idx === -1) throw new NotFoundError("Action not found");
    const swapIdx = input.direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx >= 0 && swapIdx < items.length) {
      const [moved] = items.splice(idx, 1);
      items.splice(swapIdx, 0, moved);
      await Promise.all(
        items.map((item, pos) =>
          db
            .update(projectActions)
            .set({ position: pos, updatedAt: new Date() })
            .where(eq(projectActions.id, item.id)),
        ),
      );
    }
  } else {
    const patch: Partial<typeof projectActions.$inferInsert> = { updatedAt: new Date() };
    if (input.title !== undefined) patch.title = input.title;
    if (input.isDone !== undefined) patch.isDone = input.isDone;
    const updated = await db
      .update(projectActions)
      .set(patch)
      .where(and(eq(projectActions.id, input.actionId), eq(projectActions.projectId, projectId)))
      .returning();
    if (updated.length === 0) throw new NotFoundError("Action not found");
  }

  const refreshed = await db
    .select()
    .from(projectActions)
    .where(eq(projectActions.projectId, projectId))
    .orderBy(asc(projectActions.position), asc(projectActions.createdAt));
  return refreshed.map(mapAction);
}

export async function deleteAction(projectId: string, actionId: string): Promise<void> {
  const db = getDb();
  await touchProject(projectId);
  const deleted = await db
    .delete(projectActions)
    .where(and(eq(projectActions.id, actionId), eq(projectActions.projectId, projectId)))
    .returning({ id: projectActions.id });
  if (deleted.length === 0) throw new NotFoundError("Action not found");
}

export async function createLink(
  projectId: string,
  input: z.infer<typeof linkInputSchema>,
): Promise<ProjectLinkDTO> {
  const db = getDb();
  await touchProject(projectId);
  const existing = await db
    .select({ position: projectLinks.position })
    .from(projectLinks)
    .where(eq(projectLinks.projectId, projectId));
  const nextPos = existing.length > 0 ? Math.max(...existing.map((l) => l.position)) + 1 : 0;

  const [created] = await db
    .insert(projectLinks)
    .values({
      projectId,
      label: input.label,
      url: input.url,
      kind: input.kind,
      position: nextPos,
    })
    .returning();
  return mapLink(created);
}

export async function updateLink(
  projectId: string,
  input: z.infer<typeof updateLinkSchema>,
): Promise<ProjectLinkDTO> {
  const db = getDb();
  await touchProject(projectId);
  const patch: Partial<typeof projectLinks.$inferInsert> = {};
  if (input.label !== undefined) patch.label = input.label;
  if (input.url !== undefined) patch.url = input.url;
  if (input.kind !== undefined) patch.kind = input.kind;

  const [updated] = await db
    .update(projectLinks)
    .set(patch)
    .where(and(eq(projectLinks.id, input.linkId), eq(projectLinks.projectId, projectId)))
    .returning();
  if (!updated) throw new NotFoundError("Link not found");
  return mapLink(updated);
}

export async function deleteLink(projectId: string, linkId: string): Promise<void> {
  const db = getDb();
  await touchProject(projectId);
  const deleted = await db
    .delete(projectLinks)
    .where(and(eq(projectLinks.id, linkId), eq(projectLinks.projectId, projectId)))
    .returning({ id: projectLinks.id });
  if (deleted.length === 0) throw new NotFoundError("Link not found");
}
