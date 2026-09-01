import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("organized administrator information architecture", () => {
  it("uses Topic then Area selection in the Knowledge base and gates existing Q&As by Area", () => {
    const knowledge = source("../client/src/pages/AdminKnowledgeGallery.tsx");

    expect(knowledge).toContain('trpc.admin.categories.list.useQuery()');
    expect(knowledge).toContain('aria-label="Knowledge base topic"');
    expect(knowledge).toContain('aria-label="Knowledge base focused area"');
    expect(knowledge).toContain('disabled={!topicId}');
    expect(knowledge).toContain('row.entry.subcategoryId === Number(areaId)');
    expect(knowledge).toContain('!areaId ?');
    expect(knowledge).toContain('Existing Q&As will appear here after you select the focused area.');
    expect(knowledge).toContain('setAreaId(""); resetDraft();');
    expect(knowledge).toContain('toast.success("Answer added.")');
    expect(knowledge).toContain('setAreaId(String(row.entry.subcategoryId));');
  });

  it("keeps the Topics & areas list focused on the selected topic", () => {
    const admin = source("../client/src/pages/Admin.tsx");

    expect(admin).toContain('const selectedAreas = areas?.filter(row => row.subcategory.categoryId === Number(areaCategoryId)) ?? [];');
    expect(admin).toContain('Select a topic to view or add its areas.');
    expect(admin).toContain('Choose a topic from the Topics panel to see its focused areas.');
    expect(admin).toContain('{!areaCategoryId ?');
    expect(admin).toContain('Adding an area to');
    expect(admin).toContain('Select to manage areas');
  });
});
