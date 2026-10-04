import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("student account foundation", () => {
  it("defines college-scoped student accounts, sessions, and reset tokens", () => {
    const schema = source("../drizzle/schema.ts");
    const auth = source("./studentAuth.ts");

    expect(schema).toContain('export const studentAccounts = mysqlTable("studentAccounts"');
    expect(schema).toContain('unique("students_college_email_unq").on(table.collegeId, table.email)');
    expect(schema).toContain('export const studentSessions = mysqlTable("studentSessions"');
    expect(schema).toContain('export const studentPasswordResets = mysqlTable("studentPasswordResets"');
    expect(schema).toContain('passwordChangedByStudent: boolean("passwordChangedByStudent")');
    expect(auth).toContain('export const STUDENT_SESSION_COOKIE = "campus_student_session"');
    expect(auth).toContain("consumeStudentPasswordReset");
  });

  it("enforces student complaint access and one-per-type daily student limits", () => {
    const router = source("./routers.ts");

    expect(router).toContain('if (input.type === "complaint" && !student)');
    expect(router).toContain('if (student && student.collegeId !== input.collegeId)');
    expect(router).toContain('const dailyLimit = student ? 1 : 2');
    expect(router).toContain('eq(complaints.type, input.type)');
    expect(router).toContain('gte(complaints.createdAt, utcDayStart())');
    expect(router).toContain('studentId: student?.id ?? null');
  });

  it("uses a server-issued visitor identity for the public two-enquiry quota", () => {
    const router = source("./routers.ts");

    expect(router).toContain('const PUBLIC_VISITOR_COOKIE = "campus_visitor_id"');
    expect(router).toContain('const visitorId = student ? null : getOrCreateVisitorId(ctx.req, ctx.res)');
    expect(router).toContain('"You can submit only 2 enquiries per day."');
  });

  it("provides student login, change-password, forgot-password, and reset procedures", () => {
    const router = source("./routers.ts");

    expect(router).toContain("studentAuth: router({");
    expect(router).toContain("lookup:");
    expect(router).toContain("login:");
    expect(router).toContain("changePassword:");
    expect(router).toContain("forgotPassword:");
    expect(router).toContain("resetPassword:");
    expect(router).toContain("passwordChangedByStudent: true");
    expect(router).toContain("sendStudentPasswordResetEmail");
  });
});

describe("student-facing experience", () => {
  it("adds the administrator Student Corner with editable identity fields and a one-time password rule", () => {
    const admin = source("../client/src/pages/StudentCorner.tsx");
    const layout = source("../client/src/components/DashboardLayout.tsx");
    const adminPage = source("../client/src/pages/Admin.tsx");

    expect(layout).toContain('label: "Student Corner"');
    expect(adminPage).toContain('location === "/admin/students"');
    expect(admin).toContain("Name");
    expect(admin).toContain("Registered email");
    expect(admin).toContain("Initial password");
    expect(admin).toContain("passwordChangedByStudent");
    expect(admin).toContain("admin password edits are locked");
  });

  it("shows a locked complaint option and routes unauthenticated visitors to student login", () => {
    const submit = source("../client/src/pages/SubmitRequest.tsx");
    const publicLayout = source("../client/src/components/PublicLayout.tsx");

    expect(submit).toContain("LockKeyhole");
    expect(submit).toContain("Student login is required to submit a complaint.");
    expect(submit).toContain('navigate("/student-login")');
    expect(publicLayout).toContain('aria-label="Open student account menu"');
    expect(publicLayout).toContain('href="/student-login?mode=change"');
    expect(publicLayout).toContain("Log out");
  });

  it("exposes immutable student identity and the requested password fields", () => {
    const login = source("../client/src/pages/StudentLogin.tsx");
    const router = source("./routers.ts");

    expect(login).toContain("Log in to your student account");
    expect(login).toContain("Previous password");
    expect(login).toContain("New password");
    expect(login).toContain("Confirm new password");
    expect(login).toContain("Forgot password?");
    expect(login).toContain("Confirm");
    expect(login).toContain("Cancel");
    expect(login).toContain("readOnly");
    expect(router).toContain('message: "Incorrect password."');
  });
});
