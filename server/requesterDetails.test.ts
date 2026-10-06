import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("administrator requester details", () => {
  it("joins student account identity into the college-scoped request query", () => {
    const db = source("./db.ts");
    expect(db).toContain("studentAccounts");
    expect(db).toContain("studentId: studentAccounts.id");
    expect(db).toContain("studentName: studentAccounts.name");
    expect(db).toContain("studentEmail: studentAccounts.email");
    expect(db).toContain("leftJoin(studentAccounts, eq(complaints.studentId, studentAccounts.id))");
    expect(db).toContain("eq(complaints.collegeId, collegeId)");
  });

  it("supports public-user and student requester filters", () => {
    const db = source("./db.ts");
    const router = source("./routers.ts");
    const admin = source("../client/src/pages/Admin.tsx");
    expect(db).toContain('input.requesterType === "public"');
    expect(db).toContain('input.requesterType === "student"');
    expect(router).toContain("requesterType: requesterTypeSchema.optional()");
    expect(admin).toContain('value="public">Public users');
    expect(admin).toContain('value="student">Students');
    expect(admin).toContain("requesterType: requesterType || undefined");
  });

  it("labels public and student requesters in the administrator request workspace", () => {
    const admin = source("../client/src/pages/Admin.tsx");
    expect(admin).toContain("Public user");
    expect(admin).toContain("Outside user · no student login");
    expect(admin).toContain("Student account");
    expect(admin).toContain("Registered email");
    expect(admin).toContain("Student ID");
    expect(admin).toContain("selected.studentName");
    expect(admin).toContain("selected.studentEmail");
  });
});

describe("request status notifications", () => {
  it("uses the student registered email first and public contact email as fallback", () => {
    const router = source("./routers.ts");
    const email = source("./email.ts");
    expect(router).toContain("sendRequestStatusEmail");
    expect(router).toContain("const recipient = studentEmail ?? complaint.contactEmail");
    expect(router).toContain("complaint.status !== input.status");
    expect(router).toContain("status: statusLabels[input.status]");
    expect(email).toContain("Your ${escapeHtml(input.requestType)} status has changed");
    expect(email).toContain("trackingId");
  });
});
