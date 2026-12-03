"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import {
  PROJECT_STATUSES,
  type ProjectDTO,
  type ProjectLinkKind,
  type ProjectPriority,
  type ProjectStatus,
} from "@/domain/schemas";
import { parseBulkUrls, parseSingleUrl } from "@/domain/url-normalizer";
import { catalogApi } from "@/features/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";

interface BulkDraftItem {
  name: string;
  url: string;
  label: string;
  kind: ProjectLinkKind;
  status: ProjectStatus;
  priority: ProjectPriority;
}

export function AddProjectModal({
  open,
  onOpenChange,
  initialTab = "single",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: "single" | "bulk";
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"single" | "bulk">(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  // Single form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("building");
  const [tagsText, setTagsText] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [webUrl, setWebUrl] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [singleError, setSingleError] = useState<string | null>(null);

  // Bulk form state
  const [bulkText, setBulkText] = useState("");
  const [bulkOverrides, setBulkOverrides] = useState<BulkDraftItem[] | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const parsedBulk = useMemo(() => parseBulkUrls(bulkText), [bulkText]);
  const bulkItems: BulkDraftItem[] =
    bulkOverrides ??
    parsedBulk.valid.map((v) => ({
      name: v.suggestedProjectName,
      url: v.url,
      label: v.suggestedLabel,
      kind: v.kind,
      status: "building",
      priority: "p1",
    }));

  const createSingleMutation = useMutation({
    mutationFn: catalogApi.createProject,
    onSuccess: (created) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old ? [created, ...old] : [created],
      );
      resetAndClose();
    },
    onError: (err) => {
      setSingleError(err instanceof Error ? err.message : "สร้างโปรเจคไม่สำเร็จ");
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: catalogApi.bulkCreate,
    onSuccess: (created) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old ? [...created, ...old] : created,
      );
      resetAndClose();
    },
    onError: (err) => {
      setBulkError(err instanceof Error ? err.message : "นำเข้าโปรเจคไม่สำเร็จ");
    },
  });

  function resetAndClose() {
    setName("");
    setDescription("");
    setTagsText("");
    setRepoUrl("");
    setWebUrl("");
    setIsPinned(false);
    setSingleError(null);
    setBulkText("");
    setBulkOverrides(null);
    setBulkError(null);
    onOpenChange(false);
  }

  function handleSingleSubmit() {
    if (!name.trim()) {
      setSingleError("กรุณากรอกชื่อโปรเจค");
      return;
    }
    const links: { label: string; url: string; kind: ProjectLinkKind }[] = [];
    if (repoUrl.trim()) {
      const parsed = parseSingleUrl(repoUrl);
      if (!parsed) {
        setSingleError("Repo URL ไม่ถูกต้อง");
        return;
      }
      links.push({ label: parsed.suggestedLabel, url: parsed.url, kind: "repo" });
    }
    if (webUrl.trim()) {
      const parsed = parseSingleUrl(webUrl);
      if (!parsed) {
        setSingleError("Web URL ไม่ถูกต้อง");
        return;
      }
      links.push({ label: "Live Web", url: parsed.url, kind: "web" });
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    createSingleMutation.mutate({
      name: name.trim(),
      description: description.trim(),
      status,
      priority: "p1",
      tags,
      isPinned,
      links,
    });
  }

  function handleBulkSubmit() {
    if (bulkItems.length === 0) {
      setBulkError("กรุณาวาง URL อย่างน้อย 1 บรรทัด");
      return;
    }
    bulkCreateMutation.mutate(
      bulkItems.map((item) => ({
        ...item,
        tags: [item.kind === "repo" ? "GitHub" : "Web"],
      })),
    );
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="เพิ่มโปรเจค"
      maxWidthClass="max-w-2xl"
    >
      <div className="mb-4 flex gap-2 border-b border-[var(--border-subtle)] pb-3">
        <Button
          size="sm"
          variant={tab === "single" ? "primary" : "ghost"}
          onClick={() => setTab("single")}
        >
          เพิ่มทีละโปรเจค
        </Button>
        <Button
          size="sm"
          variant={tab === "bulk" ? "primary" : "ghost"}
          onClick={() => setTab("bulk")}
        >
          Bulk-Paste URLs
        </Button>
      </div>

      {tab === "single" ? (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="add-proj-name"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              ชื่อโปรเจค *
            </label>
            <input
              id="add-proj-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="moscode-pad"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
            />
          </div>
          <div>
            <label
              htmlFor="add-proj-desc"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              คำอธิบาย
            </label>
            <input
              id="add-proj-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Status
            </label>
            <Select
              className="w-full"
              value={status}
              onValueChange={(v) => setStatus(v as ProjectStatus)}
              options={PROJECT_STATUSES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="add-proj-repo"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Repo URL
              </label>
              <input
                id="add-proj-repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="git@github.com:owner/repo.git"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs outline-none focus:border-pink-400"
              />
            </div>
            <div>
              <label
                htmlFor="add-proj-web"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Deploy / Web URL
              </label>
              <input
                id="add-proj-web"
                value={webUrl}
                onChange={(e) => setWebUrl(e.target.value)}
                placeholder="https://app.vercel.app"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs outline-none focus:border-pink-400"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="add-proj-tags"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Tags
            </label>
            <input
              id="add-proj-tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Web, Extension, Server"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 accent-pink-500"
            />
            ปักหมุดไว้ด้านบน
          </label>
          {singleError ? <p className="text-xs text-rose-500">{singleError}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={resetAndClose}>
              ยกเลิก
            </Button>
            <Button
              variant="primary"
              disabled={createSingleMutation.isPending}
              onClick={handleSingleSubmit}
            >
              {createSingleMutation.isPending ? "กำลังสร้าง..." : "สร้างโปรเจค"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="bulk-urls-input"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              URLs (บรรทัดละ 1 รายการ)
            </label>
            <textarea
              id="bulk-urls-input"
              rows={5}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setBulkOverrides(null);
              }}
              placeholder={`git@github.com:ChuBu0012/moscode-pad.git\nhttps://github.com/ChuBu0012/vscode-extension`}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-3 font-mono text-xs outline-none focus:border-pink-400"
            />
          </div>

          {parsedBulk.invalid.length > 0 ? (
            <p className="text-xs text-rose-500">
              URL ไม่ถูกต้อง {parsedBulk.invalid.length} รายการ: {parsedBulk.invalid.join(", ")}
            </p>
          ) : null}

          {bulkItems.length > 0 ? (
            <div className="max-h-52 space-y-2 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-2">
              {bulkItems.map((item, idx) => (
                <div
                  key={`${item.url}-${idx}`}
                  className="flex flex-wrap items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/50 px-2.5 py-1.5 text-xs"
                >
                  <Badge tone={item.kind === "repo" ? "pink" : "cyan"}>{item.kind}</Badge>
                  <input
                    aria-label={`ชื่อโปรเจค ${item.name}`}
                    value={item.name}
                    onChange={(e) => {
                      const next = [...bulkItems];
                      next[idx] = { ...item, name: e.target.value };
                      setBulkOverrides(next);
                    }}
                    className="w-36 rounded border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2 py-1 text-xs"
                  />
                  <span className="min-w-0 flex-1 truncate text-[var(--text-muted)]">{item.url}</span>
                  <button
                    type="button"
                    aria-label={`ลบ ${item.name}`}
                    onClick={() => setBulkOverrides(bulkItems.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {bulkError ? <p className="text-xs text-rose-500">{bulkError}</p> : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={resetAndClose}>
              ยกเลิก
            </Button>
            <Button
              variant="primary"
              disabled={bulkItems.length === 0 || bulkCreateMutation.isPending}
              onClick={handleBulkSubmit}
            >
              {bulkCreateMutation.isPending
                ? "กำลังนำเข้า..."
                : `นำเข้า ${bulkItems.length} โปรเจค`}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
