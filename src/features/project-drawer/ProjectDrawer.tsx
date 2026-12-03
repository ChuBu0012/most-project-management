"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  FolderGit2,
  Globe,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  LINK_KINDS,
  PROJECT_STATUSES,
  type ProjectDTO,
  type ProjectLinkDTO,
  type ProjectLinkKind,
  type ProjectStatus,
} from "@/domain/schemas";
import { parseSingleUrl } from "@/domain/url-normalizer";
import { catalogApi } from "@/features/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Select } from "@/components/ui/Select";

export function ProjectDrawer({
  project,
  open,
  onOpenChange,
}: {
  project: ProjectDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  // Edit-mode toggles (Read-only by default)
  const [editingMeta, setEditingMeta] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [addingLink, setAddingLink] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [addingAction, setAddingAction] = useState(false);
  const [editingActionId, setEditingActionId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);

  // Draft states for active edits
  const [nameDraft, setNameDraft] = useState("");
  const [descDraft, setDescDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState<ProjectStatus>("building");
  const [tagsDraft, setTagsDraft] = useState("");
  const [handoffDraft, setHandoffDraft] = useState("");

  const [newActionTitle, setNewActionTitle] = useState("");
  const [editActionTitle, setEditActionTitle] = useState("");

  const [linkKindDraft, setLinkKindDraft] = useState<ProjectLinkKind>("repo");
  const [linkLabelDraft, setLinkLabelDraft] = useState("");
  const [linkUrlDraft, setLinkUrlDraft] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  // Reset edit modes when switching projects or closing
  useEffect(() => {
    setEditingMeta(false);
    setEditingNote(false);
    setAddingLink(false);
    setEditingLinkId(null);
    setAddingAction(false);
    setEditingActionId(null);
    setConfirmDelete(false);
    setCopiedNote(false);
    setLinkError(null);
  }, [project?.id, open]);

  const patchProjectMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof catalogApi.updateProject>[1] }) =>
      catalogApi.updateProject(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: ["projects"] });
      const prev = queryClient.getQueryData<ProjectDTO[]>(["projects"]);
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["projects"], ctx.prev);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === updated.id ? updated : p)),
      );
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (id: string) => catalogApi.deleteProject(id),
    onSuccess: (_res, id) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.filter((p) => p.id !== id),
      );
      onOpenChange(false);
    },
  });

  const addActionMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => catalogApi.addAction(id, title),
    onSuccess: (created, { id }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === id ? { ...p, actions: [...p.actions, created] } : p)),
      );
      setNewActionTitle("");
      setAddingAction(false);
    },
  });

  const updateActionMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof catalogApi.updateAction>[1];
    }) => catalogApi.updateAction(id, payload),
    onSuccess: (actions, { id }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === id ? { ...p, actions } : p)),
      );
      setEditingActionId(null);
    },
  });

  const deleteActionMutation = useMutation({
    mutationFn: ({ id, actionId }: { id: string; actionId: string }) =>
      catalogApi.deleteAction(id, actionId),
    onSuccess: (_res, { id, actionId }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) =>
          p.id === id ? { ...p, actions: p.actions.filter((a) => a.id !== actionId) } : p,
        ),
      );
    },
  });

  const addLinkMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { label: string; url: string; kind: ProjectLinkKind };
    }) => catalogApi.addLink(id, payload),
    onSuccess: (link, { id }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === id ? { ...p, links: [...p.links, link] } : p)),
      );
      setLinkLabelDraft("");
      setLinkUrlDraft("");
      setAddingLink(false);
      setLinkError(null);
    },
    onError: (err) => {
      setLinkError(err instanceof Error ? err.message : "เพิ่มลิงก์ไม่สำเร็จ");
    },
  });

  const updateLinkMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof catalogApi.updateLink>[1];
    }) => catalogApi.updateLink(id, payload),
    onSuccess: (updated, { id }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) =>
          p.id === id
            ? { ...p, links: p.links.map((l) => (l.id === updated.id ? updated : l)) }
            : p,
        ),
      );
      setEditingLinkId(null);
      setLinkError(null);
    },
    onError: (err) => {
      setLinkError(err instanceof Error ? err.message : "แก้ไขลิงก์ไม่สำเร็จ");
    },
  });

  const deleteLinkMutation = useMutation({
    mutationFn: ({ id, linkId }: { id: string; linkId: string }) =>
      catalogApi.deleteLink(id, linkId),
    onSuccess: (_res, { id, linkId }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) =>
          p.id === id ? { ...p, links: p.links.filter((l) => l.id !== linkId) } : p,
        ),
      );
    },
  });

  if (!project) return null;

  function startEditMeta() {
    if (!project) return;
    setNameDraft(project.name);
    setDescDraft(project.description);
    setStatusDraft(project.status);
    setTagsDraft(project.tags.join(", "));
    setEditingMeta(true);
  }

  function saveMeta() {
    if (!project || !nameDraft.trim()) return;
    const tags = tagsDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    patchProjectMutation.mutate({
      id: project.id,
      patch: {
        name: nameDraft.trim(),
        description: descDraft.trim(),
        status: statusDraft,
        tags,
      },
    });
    setEditingMeta(false);
  }

  function startEditNote() {
    if (!project) return;
    setHandoffDraft(project.handoffNote);
    setEditingNote(true);
  }

  function saveNote() {
    if (!project) return;
    patchProjectMutation.mutate({
      id: project.id,
      patch: { handoffNote: handoffDraft },
    });
    setEditingNote(false);
  }

  async function copyNote() {
    if (!project?.handoffNote) return;
    await navigator.clipboard.writeText(project.handoffNote);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 1500);
  }

  function startAddLink() {
    setEditingLinkId(null);
    setLinkKindDraft("web");
    setLinkLabelDraft("");
    setLinkUrlDraft("");
    setLinkError(null);
    setAddingLink(true);
  }

  function startEditLink(link: ProjectLinkDTO) {
    setAddingLink(false);
    setEditingLinkId(link.id);
    setLinkKindDraft(link.kind);
    setLinkLabelDraft(link.label);
    setLinkUrlDraft(link.url);
    setLinkError(null);
  }

  function submitAddLink() {
    if (!project) return;
    const parsed = parseSingleUrl(linkUrlDraft);
    if (!parsed) {
      setLinkError("URL ไม่ถูกต้อง (รองรับ http(s):// หรือ git@github.com:...)");
      return;
    }
    const label = linkLabelDraft.trim() || parsed.suggestedLabel;
    addLinkMutation.mutate({
      id: project.id,
      payload: { label, url: parsed.url, kind: linkKindDraft },
    });
  }

  function submitEditLink(linkId: string) {
    if (!project) return;
    const parsed = parseSingleUrl(linkUrlDraft);
    if (!parsed) {
      setLinkError("URL ไม่ถูกต้อง (รองรับ http(s):// หรือ git@github.com:...)");
      return;
    }
    const label = linkLabelDraft.trim() || parsed.suggestedLabel;
    updateLinkMutation.mutate({
      id: project.id,
      payload: { linkId, label, url: parsed.url, kind: linkKindDraft },
    });
  }

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={project.name}
      headerExtra={
        <div className="flex items-center gap-1.5">
          <Badge tone={project.status}>{project.status}</Badge>
          <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
          <button
            type="button"
            title={project.isPinned ? "เลิกปักหมุด" : "ปักหมุด"}
            aria-label={project.isPinned ? "Unpin project" : "Pin project"}
            onClick={() =>
              patchProjectMutation.mutate({
                id: project.id,
                patch: { isPinned: !project.isPinned },
              })
            }
            className={`clicky rounded-[var(--radius-sm)] p-1.5 ${
              project.isPinned
                ? "bg-pink-400/15 text-pink-500"
                : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            {project.isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
          </button>
          <button
            type="button"
            title="แก้ไขข้อมูลโปรเจค"
            aria-label="Edit project details"
            onClick={() => (editingMeta ? setEditingMeta(false) : startEditMeta())}
            className={`clicky rounded-[var(--radius-sm)] p-1.5 ${
              editingMeta
                ? "bg-pink-400/15 text-pink-500"
                : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="ลบโปรเจค"
            aria-label="Delete project"
            onClick={() => setConfirmDelete((v) => !v)}
            className={`clicky rounded-[var(--radius-sm)] p-1.5 ${
              confirmDelete
                ? "bg-rose-500/15 text-rose-500"
                : "text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
            }`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Inline Delete Confirmation (only shown when Trash icon clicked) */}
        {confirmDelete ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5"
          >
            <span className="text-xs font-medium text-rose-500">
              ลบ &ldquo;{project.name}&rdquo; พร้อมลิงก์และงานทั้งหมด?
            </span>
            <div className="flex gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                ยกเลิก
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={deleteProjectMutation.isPending}
                onClick={() => deleteProjectMutation.mutate(project.id)}
              >
                ลบถาวร
              </Button>
            </div>
          </div>
        ) : null}

        {/* Project Overview (Read-only by default; Edit form on Pencil click) */}
        {editingMeta ? (
          <section className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 p-3.5">
            <div>
              <label
                htmlFor="edit-meta-name"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                ชื่อโปรเจค
              </label>
              <input
                id="edit-meta-name"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
              />
            </div>
            <div>
              <label
                htmlFor="edit-meta-desc"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                คำอธิบาย
              </label>
              <input
                id="edit-meta-desc"
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Status
              </label>
              <Select
                className="w-full"
                value={statusDraft}
                onValueChange={(v) => setStatusDraft(v as ProjectStatus)}
                options={PROJECT_STATUSES.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div>
              <label
                htmlFor="edit-meta-tags"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Tags
              </label>
              <input
                id="edit-meta-tags"
                value={tagsDraft}
                onChange={(e) => setTagsDraft(e.target.value)}
                placeholder="Web, Extension, Server"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="ghost" onClick={() => setEditingMeta(false)}>
                <X className="h-3.5 w-3.5" />
                ยกเลิก
              </Button>
              <Button size="sm" variant="primary" onClick={saveMeta}>
                <Check className="h-3.5 w-3.5" />
                บันทึก
              </Button>
            </div>
          </section>
        ) : (
          (project.description || project.tags.length > 0) && (
            <section className="space-y-2.5">
              {project.description ? (
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {project.description}
                </p>
              ) : null}
              {project.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <Badge key={tag} tone="neutral">
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </section>
          )
        )}

        {/* Handoff / Context Note (Read-only + Copy / Edit icon) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--text-muted)]">Handoff Note</h3>
            <div className="flex items-center gap-1">
              {project.handoffNote && !editingNote ? (
                <button
                  type="button"
                  title="คัดลอก Handoff Note"
                  aria-label="Copy handoff note"
                  onClick={copyNote}
                  className="clicky rounded-[var(--radius-sm)] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                >
                  {copiedNote ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : null}
              {!editingNote ? (
                <button
                  type="button"
                  title="แก้ไข Handoff Note"
                  aria-label="Edit handoff note"
                  onClick={startEditNote}
                  className="clicky rounded-[var(--radius-sm)] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {editingNote ? (
            <div className="space-y-2">
              <textarea
                rows={4}
                autoFocus
                value={handoffDraft}
                onChange={(e) => setHandoffDraft(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    saveNote();
                  }
                }}
                placeholder="รอบก่อนทำค้างถึงไหน / บริบทสำหรับ AI Agent รอบหน้า..."
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-3 text-sm leading-relaxed outline-none focus:border-pink-400"
              />
              <div className="flex justify-end gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setEditingNote(false)}>
                  ยกเลิก
                </Button>
                <Button size="sm" variant="primary" onClick={saveNote}>
                  บันทึก
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5 text-sm leading-relaxed">
              {project.handoffNote ? (
                <p className="whitespace-pre-wrap text-[var(--text-primary)]">
                  {project.handoffNote}
                </p>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">ยังไม่มีบันทึก</p>
              )}
            </div>
          )}
        </section>

        {/* Quick Links (Read-only rows + Plus/Edit/Delete icons) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--text-muted)]">
              Links ({project.links.length})
            </h3>
            <button
              type="button"
              title="เพิ่มลิงก์"
              aria-label="Add link"
              onClick={() => (addingLink ? setAddingLink(false) : startAddLink())}
              className={`clicky rounded-[var(--radius-sm)] p-1 ${
                addingLink
                  ? "bg-pink-400/15 text-pink-500"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            {project.links.map((link) =>
              editingLinkId === link.id ? (
                <div
                  key={link.id}
                  className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 p-2.5"
                >
                  <div className="flex flex-wrap gap-2">
                    <Select
                      value={linkKindDraft}
                      onValueChange={(v) => setLinkKindDraft(v as ProjectLinkKind)}
                      options={LINK_KINDS.map((k) => ({ value: k, label: k }))}
                    />
                    <input
                      aria-label="Link label"
                      value={linkLabelDraft}
                      onChange={(e) => setLinkLabelDraft(e.target.value)}
                      placeholder="ชื่อลิงก์"
                      className="min-w-[120px] flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2.5 py-1 text-xs outline-none focus:border-pink-400"
                    />
                  </div>
                  <input
                    aria-label="Link URL"
                    value={linkUrlDraft}
                    onChange={(e) => setLinkUrlDraft(e.target.value)}
                    placeholder="https://... หรือ git@github.com:..."
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2.5 py-1 text-xs outline-none focus:border-pink-400"
                  />
                  {linkError ? <p className="text-xs text-rose-500">{linkError}</p> : null}
                  <div className="flex justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingLinkId(null);
                        setLinkError(null);
                      }}
                    >
                      ยกเลิก
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={updateLinkMutation.isPending}
                      onClick={() => submitEditLink(link.id)}
                    >
                      บันทึก
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  key={link.id}
                  className="group flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2"
                >
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-[var(--text-primary)] hover:text-pink-500"
                  >
                    {link.kind === "repo" ? (
                      <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                    ) : (
                      <Globe className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                    )}
                    <Badge tone={link.kind === "repo" ? "pink" : link.kind === "web" ? "cyan" : "neutral"}>
                      {link.kind}
                    </Badge>
                    <span className="truncate">{link.label}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-50" />
                  </a>
                  <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    <button
                      type="button"
                      title="แก้ไขลิงก์"
                      aria-label={`Edit link ${link.label}`}
                      onClick={() => startEditLink(link)}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="ลบลิงก์"
                      aria-label={`Delete link ${link.label}`}
                      onClick={() => deleteLinkMutation.mutate({ id: project.id, linkId: link.id })}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ),
            )}
            {project.links.length === 0 && !addingLink ? (
              <p className="text-xs text-[var(--text-muted)]">ยังไม่มีลิงก์</p>
            ) : null}
          </div>

          {addingLink ? (
            <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 p-2.5">
              <div className="flex flex-wrap gap-2">
                <Select
                  value={linkKindDraft}
                  onValueChange={(v) => setLinkKindDraft(v as ProjectLinkKind)}
                  options={LINK_KINDS.map((k) => ({ value: k, label: k }))}
                />
                <input
                  aria-label="ชื่อลิงก์"
                  value={linkLabelDraft}
                  onChange={(e) => setLinkLabelDraft(e.target.value)}
                  placeholder="ชื่อลิงก์"
                  className="min-w-[120px] flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2.5 py-1 text-xs outline-none focus:border-pink-400"
                />
              </div>
              <input
                autoFocus
                aria-label="URL"
                value={linkUrlDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setLinkUrlDraft(val);
                  const detected = parseSingleUrl(val);
                  if (detected) setLinkKindDraft(detected.kind);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitAddLink();
                  }
                }}
                placeholder="https://... หรือ git@github.com:..."
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2.5 py-1 text-xs outline-none focus:border-pink-400"
              />
              {linkError ? <p className="text-xs text-rose-500">{linkError}</p> : null}
              <div className="flex justify-end gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setAddingLink(false)}>
                  ยกเลิก
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={addLinkMutation.isPending}
                  onClick={submitAddLink}
                >
                  เพิ่มลิงก์
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        {/* Next Actions (Read-only list + Plus/Edit/Reorder/Delete icons) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--text-muted)]">
              Next Actions ({project.actions.filter((a) => !a.isDone).length})
            </h3>
            <button
              type="button"
              title="เพิ่ม Next Action"
              aria-label="Add next action"
              onClick={() => setAddingAction((v) => !v)}
              className={`clicky rounded-[var(--radius-sm)] p-1 ${
                addingAction
                  ? "bg-pink-400/15 text-pink-500"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            {project.actions.map((action, idx) =>
              editingActionId === action.id ? (
                <div
                  key={action.id}
                  className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-2.5 py-1.5"
                >
                  <input
                    autoFocus
                    aria-label="แก้ไข Next Action"
                    value={editActionTitle}
                    onChange={(e) => setEditActionTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && editActionTitle.trim()) {
                        e.preventDefault();
                        updateActionMutation.mutate({
                          id: project.id,
                          payload: { actionId: action.id, title: editActionTitle.trim() },
                        });
                      } else if (e.key === "Escape") {
                        setEditingActionId(null);
                      }
                    }}
                    className="flex-1 rounded border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2 py-1 text-sm outline-none focus:border-pink-400"
                  />
                  <button
                    type="button"
                    aria-label="Save action"
                    onClick={() => {
                      if (!editActionTitle.trim()) return;
                      updateActionMutation.mutate({
                        id: project.id,
                        payload: { actionId: action.id, title: editActionTitle.trim() },
                      });
                    }}
                    className="rounded p-1 text-emerald-500 hover:bg-emerald-500/10"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel edit action"
                    onClick={() => setEditingActionId(null)}
                    className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div
                  key={action.id}
                  className="group flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={action.isDone}
                      onChange={() =>
                        updateActionMutation.mutate({
                          id: project.id,
                          payload: { actionId: action.id, isDone: !action.isDone },
                        })
                      }
                      className="h-4 w-4 accent-pink-500"
                    />
                    <span
                      className={`truncate text-sm ${
                        action.isDone
                          ? "line-through text-[var(--text-muted)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {action.title}
                    </span>
                  </label>
                  <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    <button
                      type="button"
                      disabled={idx === 0}
                      title="เลื่อนขึ้น"
                      aria-label="Move action up"
                      onClick={() =>
                        updateActionMutation.mutate({
                          id: project.id,
                          payload: { actionId: action.id, direction: "up" },
                        })
                      }
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === project.actions.length - 1}
                      title="เลื่อนลง"
                      aria-label="Move action down"
                      onClick={() =>
                        updateActionMutation.mutate({
                          id: project.id,
                          payload: { actionId: action.id, direction: "down" },
                        })
                      }
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="แก้ไขงาน"
                      aria-label={`Edit action ${action.title}`}
                      onClick={() => {
                        setEditingActionId(action.id);
                        setEditActionTitle(action.title);
                      }}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="ลบงาน"
                      aria-label={`Delete action ${action.title}`}
                      onClick={() =>
                        deleteActionMutation.mutate({ id: project.id, actionId: action.id })
                      }
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ),
            )}
            {project.actions.length === 0 && !addingAction ? (
              <p className="text-xs text-[var(--text-muted)]">ยังไม่มี Next Action</p>
            ) : null}
          </div>

          {addingAction ? (
            <div className="flex gap-2">
              <input
                autoFocus
                aria-label="Next Action ใหม่"
                value={newActionTitle}
                onChange={(e) => setNewActionTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newActionTitle.trim()) {
                    e.preventDefault();
                    addActionMutation.mutate({ id: project.id, title: newActionTitle.trim() });
                  } else if (e.key === "Escape") {
                    setAddingAction(false);
                  }
                }}
                placeholder="พิมพ์ Next Action แล้วกด Enter..."
                className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
              />
              <Button
                size="sm"
                variant="primary"
                disabled={!newActionTitle.trim() || addActionMutation.isPending}
                onClick={() =>
                  addActionMutation.mutate({ id: project.id, title: newActionTitle.trim() })
                }
              >
                เพิ่ม
              </Button>
            </div>
          ) : null}
        </section>
      </div>
    </Drawer>
  );
}
