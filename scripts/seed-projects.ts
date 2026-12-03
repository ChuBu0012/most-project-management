import { parseSingleUrl } from "../src/domain/url-normalizer";
import { createProject, listProjects } from "../src/server/services/project.service";
import type { ProjectPriority, ProjectStatus } from "../src/domain/schemas";

interface SeedSpec {
  name: string;
  rawUrl: string;
  description: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  tags: string[];
  isPinned: boolean;
}

const INITIAL_PROJECTS: SeedSpec[] = [
  {
    name: "most-agents-skill",
    rawUrl: "git@github.com:ChuBu0012/most-agents-skill.git",
    description: "คอลเลกชัน custom agent skills ส่วนตัว",
    status: "building",
    priority: "p1",
    tags: ["Agent Skill", "GitHub"],
    isPinned: true,
  },
  {
    name: "moscode-pad",
    rawUrl: "git@github.com:ChuBu0012/moscode-pad.git",
    description: "Scratchpad & code notes app",
    status: "building",
    priority: "p1",
    tags: ["Web", "Productivity", "GitHub"],
    isPinned: false,
  },
  {
    name: "awake",
    rawUrl: "git@github.com:ChuBu0012/awake.git",
    description: "Keep-awake utility",
    status: "paused",
    priority: "p2",
    tags: ["Utility", "GitHub"],
    isPinned: false,
  },
  {
    name: "dual-todolist",
    rawUrl: "git@github.com:ChuBu0012/dual-todolist.git",
    description: "Dual-mode todo list application",
    status: "maintenance",
    priority: "p2",
    tags: ["Web", "Productivity", "GitHub"],
    isPinned: false,
  },
  {
    name: "vscode-extension (quotadeck)",
    rawUrl: "https://github.com/ChuBu0012/vscode-extension",
    description: "Quotadeck VS Code extension",
    status: "maintenance",
    priority: "p0",
    tags: ["Extension", "VS Code", "GitHub"],
    isPinned: true,
  },
  {
    name: "v11_server",
    rawUrl: "git@github.com:ChuBu0012/v11_server.git",
    description: "Backend API server",
    status: "maintenance",
    priority: "p0",
    tags: ["Server", "API", "GitHub"],
    isPinned: false,
  },
];

async function main() {
  const existing = await listProjects();
  const existingNames = new Set(existing.map((p) => p.name.toLowerCase()));
  const existingUrls = new Set(existing.flatMap((p) => p.links.map((l) => l.url)));

  let added = 0;
  let skipped = 0;

  for (const item of INITIAL_PROJECTS) {
    const parsed = parseSingleUrl(item.rawUrl);
    if (!parsed) {
      throw new Error(`Invalid seed URL: ${item.rawUrl}`);
    }
    if (existingNames.has(item.name.toLowerCase()) || existingUrls.has(parsed.url)) {
      skipped += 1;
      console.log(`SKIP: ${item.name} (already exists)`);
      continue;
    }

    const created = await createProject({
      name: item.name,
      description: item.description,
      status: item.status,
      priority: item.priority,
      tags: item.tags,
      isPinned: item.isPinned,
      handoffNote: "",
      links: [
        {
          label: parsed.suggestedLabel,
          url: parsed.url,
          kind: parsed.kind,
        },
      ],
    });
    added += 1;
    console.log(`ADDED: ${created.name} -> ${parsed.url}`);
  }

  console.log(`Done. Added: ${added}, Skipped: ${skipped}, Total in DB: ${existing.length + added}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
