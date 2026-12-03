"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Command as CommandIcon,
  ExternalLink,
  FolderGit2,
  Globe,
  LayoutGrid,
  List,
  LogOut,
  Moon,
  Pin,
  Plus,
  Search,
  Sun,
  X,
} from "lucide-react";
import {
  PROJECT_STATUSES,
  type ProjectDTO,
} from "@/domain/schemas";
import { catalogApi } from "@/features/api";
import { useTheme } from "@/components/providers";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ProjectDrawer } from "@/features/project-drawer/ProjectDrawer";
import { AddProjectModal } from "@/features/add-project/AddProjectModal";
import { QuickAddLinkModal } from "@/features/add-link/QuickAddLinkModal";
import { CommandPalette } from "@/features/command-palette/CommandPalette";

export function DashboardClient({
  initialProjects,
}: {
  initialProjects: ProjectDTO[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useTheme();

  const { data: projects = initialProjects } = useQuery({
    queryKey: ["projects"],
    queryFn: catalogApi.listProjects,
    initialData: initialProjects,
  });

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [tagFilter, setTagFilter] = useState<string>("all");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quickLinkProjectId, setQuickLinkProjectId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<"single" | "bulk">("single");
  const [cmdkOpen, setCmdkOpen] = useState(false);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) ?? null,
    [projects, selectedId],
  );
  const quickLinkProject = useMemo(
    () => projects.find((p) => p.id === quickLinkProjectId) ?? null,
    [projects, quickLinkProjectId],
  );

  const pinMutation = useMutation({
    mutationFn: ({ id, isPinned }: { id: string; isPinned: boolean }) =>
      catalogApi.updateProject(id, { isPinned }),
    onMutate: async ({ id, isPinned }) => {
      await queryClient.cancelQueries({ queryKey: ["projects"] });
      const prev = queryClient.getQueryData<ProjectDTO[]>(["projects"]);
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === id ? { ...p, isPinned } : p)),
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

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of PROJECT_STATUSES) counts[s] = 0;
    for (const p of projects) {
      counts[p.status] = (counts[p.status] ?? 0) + 1;
    }
    return counts;
  }, [projects]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      for (const t of p.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (tagFilter !== "all" && !p.tags.includes(tagFilter)) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.handoffNote} ${p.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, search, statusFilter, tagFilter]);

  const pinnedProjects = useMemo(() => filtered.filter((p) => p.isPinned), [filtered]);
  const unpinnedProjects = useMemo(() => filtered.filter((p) => !p.isPinned), [filtered]);
  const hasActiveFilter =
    Boolean(search.trim()) || statusFilter !== "all" || tagFilter !== "all";

  function openAddModal(tab: "single" | "bulk") {
    setAddModalTab(tab);
    setAddModalOpen(true);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setTagFilter("all");
  }

  function renderCard(p: ProjectDTO) {
    const pendingActions = p.actions.filter((a) => !a.isDone);
    const nextAction = pendingActions[0];
    return (
      <article
        key={p.id}
        onClick={() => setSelectedId(p.id)}
        className="group relative flex cursor-pointer flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[var(--card-shadow)] transition-colors hover:border-pink-400/60"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-[var(--text-primary)] group-hover:text-pink-500">
                {p.name}
              </h3>
              {p.description ? (
                <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                  {p.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label={p.isPinned ? "Unpin project" : "Pin project"}
              onClick={(e) => {
                e.stopPropagation();
                pinMutation.mutate({ id: p.id, isPinned: !p.isPinned });
              }}
              className={`clicky rounded-[var(--radius-sm)] p-1.5 ${
                p.isPinned
                  ? "bg-pink-400/15 text-pink-500"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge tone={p.status}>{p.status}</Badge>
            {p.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} tone="neutral">
                {tag}
              </Badge>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {p.links.slice(0, 4).map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="clicky inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-pink-400/50 hover:text-[var(--text-primary)]"
              >
                {link.kind === "repo" ? (
                  <FolderGit2 className="h-3 w-3 text-pink-400" />
                ) : (
                  <Globe className="h-3 w-3 text-cyan-400" />
                )}
                <span className="max-w-[130px] truncate">{link.label}</span>
                <ExternalLink className="h-2.5 w-2.5 opacity-60" />
              </a>
            ))}
            <button
              type="button"
              aria-label={`เพิ่มลิงก์ให้ ${p.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setQuickLinkProjectId(p.id);
              }}
              className="clicky inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-dashed border-[var(--border-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:border-pink-400 hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3 w-3" />
              Link
            </button>
          </div>

          {p.handoffNote ? (
            <p className="line-clamp-2 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/65 px-2.5 py-2 text-xs text-[var(--text-secondary)]">
              {p.handoffNote}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
          <span className="truncate">
            {nextAction ? `Next: ${nextAction.title}` : "ไม่มี Next Action"}
          </span>
          <span className="shrink-0 font-mono text-[11px]">
            {p.actions.filter((a) => a.isDone).length}/{p.actions.length}
          </span>
        </div>
      </article>
    );
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      <div className="ray pointer-events-none absolute inset-x-0 top-0 h-72 opacity-55" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Top Bar */}
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-frosted)] px-4 py-3 backdrop-blur-md shadow-[var(--card-shadow)]">
          <h1 className="text-lg font-semibold tracking-tight">
            <span className="text-gradient [--from:#fb7185] [--to:#a78bfa]">
              Project Catalog
            </span>
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => setCmdkOpen(true)} aria-label="Quick Switch">
              <CommandIcon className="h-3.5 w-3.5" />
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-1 text-[10px]">
                ⌘K
              </kbd>
            </Button>
            <Button size="sm" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </Button>
            <Button size="sm" variant="primary" onClick={() => openAddModal("single")}>
              <Plus className="h-3.5 w-3.5" />
              เพิ่มโปรเจค
            </Button>
            <Button size="sm" variant="ghost" onClick={handleLogout} aria-label="Logout">
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </header>

        {/* Compact Status Filter Strip */}
        <nav aria-label="Filter by status" className="mb-4 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`clicky inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-3 py-1 text-xs font-medium ${
              statusFilter === "all"
                ? "border-pink-400 bg-pink-400/12 text-pink-600 dark:text-pink-300"
                : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]"
            }`}
          >
            <span>ทั้งหมด</span>
            <span className="font-mono text-[11px] opacity-80">{projects.length}</span>
          </button>
          {PROJECT_STATUSES.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(active ? "all" : st)}
                className={`clicky inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-3 py-1 text-xs font-medium capitalize ${
                  active
                    ? "border-pink-400 bg-pink-400/12 text-pink-600 dark:text-pink-300"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]"
                }`}
              >
                <span>{st}</span>
                <span className="font-mono text-[11px] opacity-80">{statusCounts[st] ?? 0}</span>
              </button>
            );
          })}
        </nav>

        {/* Filter Toolbar & View Toggle */}
        <section className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                aria-label="ค้นหาโปรเจค"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อ, tag, handoff..."
                className="w-56 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-card)] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-pink-400"
              />
            </div>
            <Select
              value={tagFilter}
              onValueChange={setTagFilter}
              options={[
                { value: "all", label: "ทุก Tag" },
                ...allTags.map((t) => ({ value: t, label: t })),
              ]}
            />
            {hasActiveFilter ? (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" />
                ล้างตัวกรอง
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1">
            <Button
              size="sm"
              variant={viewMode === "grid" ? "primary" : "ghost"}
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant={viewMode === "list" ? "primary" : "ghost"}
              onClick={() => setViewMode("list")}
              aria-label="List view"
            >
              <List className="h-3.5 w-3.5" />
            </Button>
          </div>
        </section>

        {/* Empty State */}
        {projects.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-12 text-center">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              ยังไม่มีโปรเจคใน Catalog
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              เพิ่มโปรเจคทีละรายการ หรือวาง URL หลายบรรทัดพร้อมกันเพื่อเริ่มต้น
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="primary" onClick={() => openAddModal("bulk")}>
                Bulk-Paste URLs
              </Button>
              <Button variant="secondary" onClick={() => openAddModal("single")}>
                เพิ่มทีละโปรเจค
              </Button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-10 text-center">
            <p className="text-xs text-[var(--text-muted)]">ไม่พบโปรเจคที่ตรงกับตัวกรอง</p>
            <Button size="sm" variant="ghost" onClick={clearFilters} className="mt-2">
              ล้างตัวกรองทั้งหมด
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Pinned Section */}
            {pinnedProjects.length > 0 ? (
              <section className="space-y-3">
                <h2 className="flex items-center gap-1.5 text-xs font-medium text-pink-500">
                  <Pin className="h-3.5 w-3.5" />
                  Pinned ({pinnedProjects.length})
                </h2>
                {viewMode === "grid" ? (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {pinnedProjects.map(renderCard)}
                  </div>
                ) : (
                  <ProjectTable projects={pinnedProjects} onSelect={setSelectedId} />
                )}
              </section>
            ) : null}

            {/* All / Unpinned Projects */}
            {unpinnedProjects.length > 0 ? (
              <section className="space-y-3">
                <h2 className="text-xs font-medium text-[var(--text-muted)]">
                  Projects ({unpinnedProjects.length})
                </h2>
                {viewMode === "grid" ? (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {unpinnedProjects.map(renderCard)}
                  </div>
                ) : (
                  <ProjectTable projects={unpinnedProjects} onSelect={setSelectedId} />
                )}
              </section>
            ) : null}
          </div>
        )}
      </div>

      <ProjectDrawer
        project={selectedProject}
        open={Boolean(selectedProject)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />

      <AddProjectModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        initialTab={addModalTab}
      />

      <QuickAddLinkModal
        project={quickLinkProject}
        open={Boolean(quickLinkProject)}
        onOpenChange={(open) => {
          if (!open) setQuickLinkProjectId(null);
        }}
      />

      <CommandPalette
        open={cmdkOpen}
        onOpenChange={setCmdkOpen}
        projects={projects}
        onSelectProject={setSelectedId}
        onOpenAddSingle={() => openAddModal("single")}
        onOpenAddBulk={() => openAddModal("bulk")}
        onToggleView={() => setViewMode((v) => (v === "grid" ? "list" : "grid"))}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
      />
    </div>
  );
}

function ProjectTable({
  projects,
  onSelect,
}: {
  projects: ProjectDTO[];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--card-shadow)]">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 text-[var(--text-muted)]">
            <th className="px-4 py-2.5 font-semibold">Project</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="px-3 py-2.5 font-semibold">Links</th>
            <th className="px-4 py-2.5 font-semibold">Next Action</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => {
            const nextAction = p.actions.find((a) => !a.isDone);
            return (
              <tr
                key={p.id}
                onClick={() => onSelect(p.id)}
                className="cursor-pointer border-b border-[var(--border-subtle)] last:border-none hover:bg-[var(--surface-subtle)]/40"
              >
                <td className="px-4 py-3">
                  <div className="font-semibold text-[var(--text-primary)]">{p.name}</div>
                  {p.tags.length > 0 ? (
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {p.tags.join(", ")}
                    </div>
                  ) : null}
                </td>
                <td className="px-3 py-3">
                  <Badge tone={p.status}>{p.status}</Badge>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    {p.links.slice(0, 3).map((l) => (
                      <a
                        key={l.id}
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-pink-400"
                      >
                        {l.label}
                      </a>
                    ))}
                  </div>
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-[var(--text-secondary)]">
                  {nextAction ? nextAction.title : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
