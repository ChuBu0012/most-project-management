"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LINK_KINDS,
  type ProjectDTO,
  type ProjectLinkKind,
} from "@/domain/schemas";
import { parseSingleUrl } from "@/domain/url-normalizer";
import { catalogApi } from "@/features/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";

export function QuickAddLinkModal({
  project,
  open,
  onOpenChange,
}: {
  project: ProjectDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<ProjectLinkKind>("web");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUrl("");
      setLabel("");
      setKind("web");
      setError(null);
    }
  }, [open, project?.id]);

  const addLinkMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { label: string; url: string; kind: ProjectLinkKind };
    }) => catalogApi.addLink(id, payload),
    onSuccess: (created, { id }) => {
      queryClient.setQueryData<ProjectDTO[]>(["projects"], (old) =>
        old?.map((p) => (p.id === id ? { ...p, links: [...p.links, created] } : p)),
      );
      onOpenChange(false);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "เพิ่มลิงก์ไม่สำเร็จ");
    },
  });

  if (!project) return null;

  function handleUrlChange(val: string) {
    setUrl(val);
    setError(null);
    const parsed = parseSingleUrl(val);
    if (parsed) {
      setKind(parsed.kind);
      if (!label.trim()) {
        setLabel(parsed.suggestedLabel);
      }
    }
  }

  function handleSubmit() {
    if (!project) return;
    const parsed = parseSingleUrl(url);
    if (!parsed) {
      setError("URL ไม่ถูกต้อง (รองรับ http(s):// หรือ git@github.com:...)");
      return;
    }
    addLinkMutation.mutate({
      id: project.id,
      payload: {
        label: label.trim() || parsed.suggestedLabel,
        url: parsed.url,
        kind,
      },
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`เพิ่มลิงก์ให้ ${project.name}`}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3">
        <div>
          <label
            htmlFor="quick-link-url"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            URL (Deploy / Web / Repo) *
          </label>
          <input
            id="quick-link-url"
            autoFocus
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="https://my-app.vercel.app/"
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm outline-none focus:border-pink-400"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              ประเภท
            </label>
            <Select
              className="w-full"
              value={kind}
              onValueChange={(v) => setKind(v as ProjectLinkKind)}
              options={LINK_KINDS.map((k) => ({ value: k, label: k }))}
            />
          </div>
          <div className="col-span-2">
            <label
              htmlFor="quick-link-label"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              ชื่อลิงก์
            </label>
            <input
              id="quick-link-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Vercel Live, Open VSX..."
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs outline-none focus:border-pink-400"
            />
          </div>
        </div>

        {error ? <p className="text-xs text-rose-500">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button
            variant="primary"
            disabled={addLinkMutation.isPending}
            onClick={handleSubmit}
          >
            {addLinkMutation.isPending ? "กำลังบันทึก..." : "เพิ่มลิงก์"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
