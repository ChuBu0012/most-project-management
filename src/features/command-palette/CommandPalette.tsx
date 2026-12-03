"use client";

import { Command } from "cmdk";
import { useEffect } from "react";
import { FolderGit2, LayoutGrid, LogOut, Moon, Plus, Upload } from "lucide-react";
import type { ProjectDTO } from "@/domain/schemas";
import { Badge } from "@/components/ui/Badge";

export function CommandPalette({
  open,
  onOpenChange,
  projects,
  onSelectProject,
  onOpenAddSingle,
  onOpenAddBulk,
  onToggleView,
  onToggleTheme,
  onLogout,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectDTO[];
  onSelectProject: (id: string) => void;
  onOpenAddSingle: () => void;
  onOpenAddBulk: () => void;
  onToggleView: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[14vh] backdrop-blur-xs"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="spring-in w-full max-w-lg overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--overlay-shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Quick Switcher" className="w-full">
          <div className="flex items-center border-b border-[var(--border-subtle)] px-4">
            <Command.Input
              autoFocus
              placeholder="ค้นหาโปรเจคหรือคำสั่ง..."
              className="w-full bg-transparent py-3.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            />
            <kbd className="rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-xs text-[var(--text-muted)]">
              ไม่พบโปรเจคหรือคำสั่ง
            </Command.Empty>

            <Command.Group
              heading="Projects"
              className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]"
            >
              {projects.map((p) => (
                <Command.Item
                  key={p.id}
                  value={`${p.name} ${p.status} ${p.tags.join(" ")}`}
                  onSelect={() => {
                    onSelectProject(p.id);
                    onOpenChange(false);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text-primary)] aria-selected:bg-[var(--surface-subtle)]"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FolderGit2 className="h-4 w-4 text-pink-400" />
                    <span className="truncate font-medium">{p.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Badge tone={p.status}>{p.status}</Badge>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Commands"
              className="mt-2 px-2 py-1 text-xs font-medium text-[var(--text-muted)]"
            >
              <Command.Item
                value="add project single"
                onSelect={() => {
                  onOpenChange(false);
                  onOpenAddSingle();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm aria-selected:bg-[var(--surface-subtle)]"
              >
                <Plus className="h-4 w-4 text-pink-400" />
                เพิ่มโปรเจค
              </Command.Item>
              <Command.Item
                value="bulk paste urls"
                onSelect={() => {
                  onOpenChange(false);
                  onOpenAddBulk();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm aria-selected:bg-[var(--surface-subtle)]"
              >
                <Upload className="h-4 w-4 text-violet-400" />
                Bulk-Paste URLs
              </Command.Item>
              <Command.Item
                value="toggle grid list view"
                onSelect={() => {
                  onOpenChange(false);
                  onToggleView();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm aria-selected:bg-[var(--surface-subtle)]"
              >
                <LayoutGrid className="h-4 w-4 text-cyan-400" />
                สลับมุมมอง Grid / List
              </Command.Item>
              <Command.Item
                value="toggle dark light theme"
                onSelect={() => {
                  onOpenChange(false);
                  onToggleTheme();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm aria-selected:bg-[var(--surface-subtle)]"
              >
                <Moon className="h-4 w-4 text-amber-400" />
                สลับโหมด Light / Dark
              </Command.Item>
              <Command.Item
                value="logout sign out"
                onSelect={() => {
                  onOpenChange(false);
                  onLogout();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-rose-500 aria-selected:bg-[var(--surface-subtle)]"
              >
                <LogOut className="h-4 w-4" />
                ออกจากระบบ
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
