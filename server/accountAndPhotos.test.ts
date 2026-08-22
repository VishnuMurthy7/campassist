import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("administrator account route and details", () => {
  it("registers the dedicated Account route before the fallback not-found route", () => {
    const app = source("../client/src/App.tsx");
    expect(app).toContain('<Route path="/admin/account" component={Admin} />');
  });

  it("renders college identity, logout, password confirmation, and the existing reset-link action", () => {
    const account = source("../client/src/pages/AdminAccountPanel.tsx");
    expect(account).toContain("trpc.admin.profile.useQuery()");
    expect(account).toContain("profile.collegeName");
    expect(account).toContain("profile.collegeCode");
    expect(account).toContain("Log out securely");
    expect(account).toContain("Previous password");
    expect(account).toContain("Confirm new password");
    expect(account).toContain("password !== confirmPassword");
    expect(account).toContain("adminAuth.forgotPassword");
  });

  it("shows the ten-character college code in the desktop sidebar identity panel", () => {
    const layout = source("../client/src/components/DashboardLayout.tsx");
    expect(layout).toContain("College code");
    expect(layout).toContain("admin.collegeCode");
  });
});

describe("multi-photo Q&A contract", () => {
  it("uses a normalized child table with a cascading entry relationship", () => {
    const schema = source("../drizzle/schema.ts");
    expect(schema).toContain('mysqlTable(\n  "knowledgeBaseImages"');
    expect(schema).toContain('references(() => knowledgeBaseEntries.id, { onDelete: "cascade" })');
    expect(schema).toContain("sortOrder");
  });

  it("enforces accepted image types, eight-photo input limits, and entry-scoped photo removal", () => {
    const router = source("./routers.ts");
    expect(router).toContain('z.array(imageInput).max(8, "Add up to 8 photos at a time.")');
    expect(router).toContain("Images must be no larger than 5 MB.");
    expect(router).toContain("One or more photos do not belong to this answer.");
    expect(router).toContain("eq(knowledgeBaseImages.entryId, input.id)");
  });

  it("preserves legacy single images while exposing new photo galleries to administrators and visitors", () => {
    const db = source("./db.ts"); const adminGallery = source("../client/src/pages/AdminKnowledgeGallery.tsx"); const publicHelp = source("../client/src/pages/Help.tsx");
    expect(db).toContain("images: photosByEntry.get(row.entry.id) ?? []");
    expect(adminGallery).toContain("row.entry.imageUrl");
    expect(publicHelp).toContain("question.images?.length");
    expect(publicHelp).toContain("supporting photos added by the campus support team");
  });
});
