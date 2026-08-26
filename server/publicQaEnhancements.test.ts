import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { relatedKeywords } from "./db";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("public Q&A enhancements", () => {
  it("extracts deduplicated meaningful words while excluding generic guidance words", () => {
    expect(relatedKeywords("How do I submit a scholarship request? Scholarship documents are needed.")).toEqual(["submit", "scholarship", "request", "documents"]);
    expect(relatedKeywords("This campus help answer explains what you need.")).toEqual(["explains"]);
  });

  it("adds a college-scoped related-question catalog procedure", () => {
    const router = source("./routers.ts");
    const database = source("./db.ts");

    expect(router).toContain("relatedQuestions: publicProcedure");
    expect(router).toContain("getRelatedPublicKnowledgeBaseEntries(input.collegeId, input.questionId)");
    expect(database).toContain("slice(0, 2)");
    expect(database).toContain("eq(categories.collegeId, collegeId)");
  });

  it("keeps Q&A photos in-app with close, Back, bounded zoom, related answers, and request help", () => {
    const help = source("../client/src/pages/Help.tsx");

    expect(help).toContain("<Dialog open={Boolean(viewerPhoto)}");
    expect(help).toContain("window.history.pushState");
    expect(help).toContain('window.addEventListener("popstate", closeOnBack)');
    expect(help).toContain("const MIN_ZOOM = 1");
    expect(help).toContain("const MAX_ZOOM = 3");
    expect(help).toContain('aria-label="Zoom in"');
    expect(help).toContain('aria-label="Zoom out"');
    expect(help).toContain('aria-label="Reset zoom"');
    expect(help).toContain("setViewerZoom(MIN_ZOOM)");
    expect(help).toContain("[&_[data-slot=dialog-close]]:!bg-[#d9414e]");
    expect(help).toContain("Related answers");
    expect(help).toContain("trpc.catalog.relatedQuestions.useQuery");
    expect(help).toContain('href="/submit"');
    expect(help).not.toContain('target="_blank"');
  });
});
