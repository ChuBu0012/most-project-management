export type LinkKind = "repo" | "web" | "docs" | "design" | "other";

export interface NormalizedLink {
  url: string;
  kind: LinkKind;
  suggestedLabel: string;
  suggestedProjectName: string;
}

const REPO_HOSTS = new Set(["github.com", "gitlab.com", "bitbucket.org", "codeberg.org"]);
const DOCS_HINTS = ["notion.so", "notion.site", "docs.", "readme.", "gitbook.io"];
const DESIGN_HINTS = ["figma.com", "canva.com", "dribbble.com", "excalidraw.com"];

/**
 * Converts git SSH URLs (e.g. `git@github.com:owner/repo.git` or `ssh://git@github.com/owner/repo.git`)
 * into clean `https://` URLs. Leaves standard URLs trimmed.
 */
export function sshGitToHttps(raw: string): string {
  const trimmed = raw.trim();
  const scpMatch = trimmed.match(/^git@([^:]+):(.+?)(?:\.git)?$/i);
  if (scpMatch) {
    const [, host, path] = scpMatch;
    return `https://${host}/${path.replace(/^\/+/, "")}`;
  }

  const sshMatch = trimmed.match(/^ssh:\/\/git@([^/]+)\/(.+?)(?:\.git)?$/i);
  if (sshMatch) {
    const [, host, path] = sshMatch;
    return `https://${host}/${path.replace(/^\/+/, "")}`;
  }

  if (/^https?:\/\/(github\.com|gitlab\.com|bitbucket\.org)\/.+\.git$/i.test(trimmed)) {
    return trimmed.replace(/\.git$/i, "");
  }

  return trimmed;
}

/**
 * Validates that a URL (after SSH normalization) uses only `http:` or `https:`.
 * Returns normalized href or null if invalid/unsafe.
 */
export function normalizeSafeUrl(raw: string): string | null {
  const candidate = sshGitToHttps(raw);
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function detectLinkKind(urlStr: string): LinkKind {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (REPO_HOSTS.has(host)) return "repo";
    if (DESIGN_HINTS.some((h) => host.includes(h))) return "design";
    if (DOCS_HINTS.some((h) => host.includes(h))) return "docs";
    return "web";
  } catch {
    return "other";
  }
}

export function suggestNamesFromUrl(urlStr: string, kind: LinkKind): {
  projectName: string;
  label: string;
} {
  try {
    const parsed = new URL(urlStr);
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (kind === "repo" && segments.length >= 2) {
      const repoName = segments[segments.length - 1];
      return {
        projectName: repoName,
        label: `${segments.slice(-2).join("/")}`,
      };
    }
    const host = parsed.hostname.replace(/^www\./, "");
    const firstPart = host.split(".")[0] || host;
    return {
      projectName: firstPart,
      label: host,
    };
  } catch {
    return { projectName: "untitled-project", label: "Link" };
  }
}

/**
 * Normalizes a single URL input and infers its kind + suggested names.
 */
export function parseSingleUrl(raw: string): NormalizedLink | null {
  const url = normalizeSafeUrl(raw);
  if (!url) return null;
  const kind = detectLinkKind(url);
  const { projectName, label } = suggestNamesFromUrl(url, kind);
  return {
    url,
    kind,
    suggestedLabel: label,
    suggestedProjectName: projectName,
  };
}

export interface BulkParseResult {
  valid: NormalizedLink[];
  invalid: string[];
}

/**
 * Parses multi-line pasted URLs (ignoring blank lines and `#` comments).
 */
export function parseBulkUrls(rawText: string): BulkParseResult {
  const valid: NormalizedLink[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parsed = parseSingleUrl(trimmed);
    if (!parsed) {
      invalid.push(trimmed);
      continue;
    }
    if (seen.has(parsed.url)) continue;
    seen.add(parsed.url);
    valid.push(parsed);
  }

  return { valid, invalid };
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "project";
}
