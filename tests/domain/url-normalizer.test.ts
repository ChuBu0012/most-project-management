import { describe, expect, it } from "vitest";
import {
  normalizeSafeUrl,
  parseBulkUrls,
  parseSingleUrl,
  slugify,
  sshGitToHttps,
} from "@/domain/url-normalizer";
import { createProjectSchema, linkInputSchema } from "@/domain/schemas";

describe("url-normalizer", () => {
  it("converts git@github.com SSH URLs to HTTPS and detects repo kind", () => {
    const parsed = parseSingleUrl("git@github.com:ChuBu0012/v11_server.git");
    expect(parsed).toEqual({
      url: "https://github.com/ChuBu0012/v11_server",
      kind: "repo",
      suggestedLabel: "ChuBu0012/v11_server",
      suggestedProjectName: "v11_server",
    });
  });

  it("converts ssh://git@ URLs to HTTPS", () => {
    expect(sshGitToHttps("ssh://git@github.com/ChuBu0012/awake.git")).toBe(
      "https://github.com/ChuBu0012/awake",
    );
  });

  it("detects web, docs, and design links", () => {
    expect(parseSingleUrl("https://moscode-pad.vercel.app/")?.kind).toBe("web");
    expect(parseSingleUrl("https://www.figma.com/file/abc/Design")?.kind).toBe("design");
    expect(parseSingleUrl("https://docs.example.com/guide")?.kind).toBe("docs");
  });

  it("rejects unsafe protocols like javascript: and data:", () => {
    expect(normalizeSafeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeSafeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(normalizeSafeUrl("file:///etc/passwd")).toBeNull();
  });

  it("parses multi-line bulk URLs, skipping comments, blanks, and duplicates", () => {
    const raw = `
      # My repos
      git@github.com:ChuBu0012/most-agents-skill.git
      https://github.com/ChuBu0012/most-agents-skill
      git@github.com:ChuBu0012/moscode-pad.git
      javascript:alert(1)
      https://quotadeck.dev
    `;
    const result = parseBulkUrls(raw);
    expect(result.valid).toHaveLength(3);
    expect(result.valid.map((v) => v.suggestedProjectName)).toEqual([
      "most-agents-skill",
      "moscode-pad",
      "quotadeck",
    ]);
    expect(result.invalid).toEqual(["javascript:alert(1)"]);
  });

  it("slugifies names cleanly", () => {
    expect(slugify("vscode-extension (quotadeck)")).toBe("vscode-extension-quotadeck");
  });
});

describe("zod schemas", () => {
  it("normalizes SSH URL inside linkInputSchema and rejects XSS schemes", () => {
    const ok = linkInputSchema.safeParse({
      label: "Repo",
      url: "git@github.com:ChuBu0012/awake.git",
      kind: "repo",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.url).toBe("https://github.com/ChuBu0012/awake");
    }

    const bad = linkInputSchema.safeParse({
      label: "Bad",
      url: "javascript:void(0)",
      kind: "other",
    });
    expect(bad.success).toBe(false);
  });

  it("validates createProjectSchema defaults", () => {
    const parsed = createProjectSchema.parse({ name: "awake" });
    expect(parsed.status).toBe("building");
    expect(parsed.priority).toBe("p1");
    expect(parsed.isPinned).toBe(false);
  });
});
