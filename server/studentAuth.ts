import crypto from "node:crypto";
import { promisify } from "node:util";
import { parse } from "cookie";
import { and, eq, gt, isNull } from "drizzle-orm";
import { studentAccounts, studentPasswordResets, studentSessions, colleges } from "../drizzle/schema";
import { getSessionCookieOptions } from "./_core/cookies";
import { getDb } from "./db";

const scrypt = promisify(crypto.scrypt);
export const STUDENT_SESSION_COOKIE = "campus_student_session";
export const STUDENT_SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;
const RESET_TOKEN_MAX_AGE_MS = 1000 * 60 * 30;

export type StudentIdentity = {
  id: number;
  name: string;
  email: string;
  collegeId: number;
  collegeName: string;
  collegeCode: string;
};

function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function hashStudentPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyStudentPassword(password: string, stored: string) {
  const [salt, encoded] = stored.split(":");
  if (!salt || !encoded) return false;
  const derived = await scrypt(password, salt, 64) as Buffer;
  const expected = Buffer.from(encoded, "hex");
  return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
}

export async function getStudentFromRequest(req: { headers: { cookie?: string } }): Promise<StudentIdentity | null> {
  const rawToken = parse(req.headers.cookie ?? "")[STUDENT_SESSION_COOKIE];
  if (!rawToken) return null;
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select({ account: studentAccounts, college: colleges })
    .from(studentSessions)
    .innerJoin(studentAccounts, eq(studentSessions.studentId, studentAccounts.id))
    .innerJoin(colleges, eq(studentAccounts.collegeId, colleges.id))
    .where(and(eq(studentSessions.tokenHash, sha256(rawToken)), gt(studentSessions.expiresAt, new Date()), eq(studentAccounts.isActive, true)))
    .limit(1);
  if (!row) return null;
  return { id: row.account.id, name: row.account.name, email: row.account.email, collegeId: row.college.id, collegeName: row.college.name, collegeCode: row.college.code };
}

export async function createStudentSession(studentId: number, req: any, res: any) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const token = crypto.randomBytes(32).toString("base64url");
  await db.insert(studentSessions).values({ studentId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + STUDENT_SESSION_MAX_AGE_MS) });
  res.cookie(STUDENT_SESSION_COOKIE, token, { ...getSessionCookieOptions(req), maxAge: STUDENT_SESSION_MAX_AGE_MS });
}

export async function destroyStudentSession(req: any, res: any) {
  const rawToken = parse(req.headers.cookie ?? "")[STUDENT_SESSION_COOKIE];
  const db = await getDb();
  if (db && rawToken) await db.delete(studentSessions).where(eq(studentSessions.tokenHash, sha256(rawToken)));
  res.clearCookie(STUDENT_SESSION_COOKIE, { ...getSessionCookieOptions(req), maxAge: -1 });
}

export async function createStudentPasswordReset(studentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const token = crypto.randomBytes(32).toString("base64url");
  await db.insert(studentPasswordResets).values({ studentId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_TOKEN_MAX_AGE_MS) });
  return token;
}

export async function consumeStudentPasswordReset(token: string) {
  const db = await getDb();
  if (!db) return null;
  const [reset] = await db.select().from(studentPasswordResets)
    .where(and(eq(studentPasswordResets.tokenHash, sha256(token)), gt(studentPasswordResets.expiresAt, new Date()), isNull(studentPasswordResets.usedAt)))
    .limit(1);
  return reset ?? null;
}
