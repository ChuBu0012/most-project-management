import type {
  ProjectActionDTO,
  ProjectDTO,
  ProjectLinkDTO,
  ProjectLinkKind,
  ProjectPriority,
  ProjectStatus,
} from "@/domain/schemas";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401 && typeof window !== "undefined") {
    window.location.href = "/login";
    throw new ApiError("Unauthorized", 401);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error ?? "Request failed", res.status);
  }
  return data as T;
}

export const catalogApi = {
  listProjects: () => requestJson<{ projects: ProjectDTO[] }>("/api/projects").then((d) => d.projects),

  createProject: (payload: {
    name: string;
    description?: string;
    status?: ProjectStatus;
    priority?: ProjectPriority;
    tags?: string[];
    isPinned?: boolean;
    handoffNote?: string;
    links?: { label: string; url: string; kind: ProjectLinkKind }[];
  }) =>
    requestJson<{ project: ProjectDTO }>("/api/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((d) => d.project),

  bulkCreate: (
    items: {
      name: string;
      url: string;
      label: string;
      kind: ProjectLinkKind;
      status: ProjectStatus;
      priority: ProjectPriority;
      tags: string[];
    }[],
  ) =>
    requestJson<{ projects: ProjectDTO[] }>("/api/projects/bulk", {
      method: "POST",
      body: JSON.stringify({ items }),
    }).then((d) => d.projects),

  updateProject: (
    id: string,
    patch: Partial<{
      name: string;
      description: string;
      status: ProjectStatus;
      priority: ProjectPriority;
      tags: string[];
      isPinned: boolean;
      handoffNote: string;
    }>,
  ) =>
    requestJson<{ project: ProjectDTO }>(`/api/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }).then((d) => d.project),

  deleteProject: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/projects/${id}`, { method: "DELETE" }),

  addAction: (projectId: string, title: string) =>
    requestJson<{ action: ProjectActionDTO }>(`/api/projects/${projectId}/actions`, {
      method: "POST",
      body: JSON.stringify({ title }),
    }).then((d) => d.action),

  updateAction: (
    projectId: string,
    payload: { actionId: string; title?: string; isDone?: boolean; direction?: "up" | "down" },
  ) =>
    requestJson<{ actions: ProjectActionDTO[] }>(`/api/projects/${projectId}/actions`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }).then((d) => d.actions),

  deleteAction: (projectId: string, actionId: string) =>
    requestJson<{ ok: boolean }>(`/api/projects/${projectId}/actions`, {
      method: "DELETE",
      body: JSON.stringify({ actionId }),
    }),

  addLink: (projectId: string, payload: { label: string; url: string; kind: ProjectLinkKind }) =>
    requestJson<{ link: ProjectLinkDTO }>(`/api/projects/${projectId}/links`, {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((d) => d.link),

  updateLink: (
    projectId: string,
    payload: { linkId: string; label?: string; url?: string; kind?: ProjectLinkKind },
  ) =>
    requestJson<{ link: ProjectLinkDTO }>(`/api/projects/${projectId}/links`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }).then((d) => d.link),

  deleteLink: (projectId: string, linkId: string) =>
    requestJson<{ ok: boolean }>(`/api/projects/${projectId}/links`, {
      method: "DELETE",
      body: JSON.stringify({ linkId }),
    }),
};
