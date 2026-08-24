import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("administrator request decisions", () => {
  it("stores a distinct rejected status and makes it available to request filtering", () => {
    const schema = source("../drizzle/schema.ts");
    const router = source("./routers.ts");
    const db = source("./db.ts");

    expect(schema).toContain('mysqlEnum("status", ["open", "in_progress", "resolved", "closed", "rejected"])');
    expect(router).toContain('z.enum(["open", "in_progress", "resolved", "closed", "rejected"])');
    expect(db).toContain('"closed" | "rejected"');
  });

  it("provides administrator reject and permanent-delete controls with explicit confirmations", () => {
    const admin = source("../client/src/pages/Admin.tsx");

    expect(admin).toContain('Reject request');
    expect(admin).toContain('status: "rejected"');
    expect(admin).toContain('Delete permanently');
    expect(admin).toContain('Delete this request permanently? This cannot be undone.');
    expect(admin).toContain("trpc.admin.complaints.delete.useMutation");
  });

  it("enforces college scoping before deleting a request", () => {
    const router = source("./routers.ts");

    expect(router).toContain('delete: adminProcedure.input(z.object({ id: collegeIdSchema }))');
    expect(router).toContain('eq(complaints.collegeId, admin.collegeId)');
    expect(router).toContain('await db.delete(complaints).where(and(eq(complaints.id, input.id), eq(complaints.collegeId, admin.collegeId)))');
  });

  it("shows a rejected outcome to public request trackers", () => {
    const tracker = source("../client/src/pages/TrackRequest.tsx");

    expect(tracker).toContain('rejected: { label: "Rejected"');
    expect(tracker).toContain("reviewed and rejected this request");
  });
});

describe("duplicate college-name registration", () => {
  it("blocks an existing college name before checking the administrator email", () => {
    const router = source("./routers.ts");
    const schema = source("../drizzle/schema.ts");
    const existingCollegeIndex = router.indexOf("const [existingCollege]");
    const existingAccountIndex = router.indexOf("const [existingAccount]");

    expect(existingCollegeIndex).toBeGreaterThan(-1);
    expect(existingAccountIndex).toBeGreaterThan(existingCollegeIndex);
    expect(router).toContain('message: "College name already exists"');
    expect(schema).toContain('unique("colleges_name_unq").on(table.name)');
  });
});
