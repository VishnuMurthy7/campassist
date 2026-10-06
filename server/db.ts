import { and, asc, count, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { categories, colleges, complaints, InsertUser, knowledgeBaseEntries, knowledgeBaseImages, studentAccounts, subcategories, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

const RELATED_STOP_WORDS = new Set(["about", "after", "again", "also", "answer", "answers", "because", "before", "being", "between", "campus", "could", "does", "each", "from", "have", "help", "into", "more", "need", "needed", "only", "other", "please", "question", "should", "that", "their", "there", "these", "they", "this", "through", "using", "what", "when", "which", "with", "would", "your"]);

export function relatedKeywords(value: string) {
  return Array.from(new Set((value.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).filter(word => !RELATED_STOP_WORDS.has(word)))).slice(0, 24);
}

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = drizzle(process.env.DATABASE_URL); }
    catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  for (const field of ["name", "email", "loginMethod"] as const) if (user[field] !== undefined) { values[field] = user[field] ?? null; updateSet[field] = user[field] ?? null; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  return (await db.select().from(users).where(eq(users.openId, openId)).limit(1))[0];
}

export async function getPublicCategories(collegeId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).where(and(eq(categories.collegeId, collegeId), eq(categories.isActive, true))).orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getPublicSubcategories(collegeId: number, categoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ subcategory: subcategories }).from(subcategories).innerJoin(categories, eq(subcategories.categoryId, categories.id)).where(and(eq(categories.collegeId, collegeId), eq(categories.id, categoryId), eq(categories.isActive, true), eq(subcategories.isActive, true))).orderBy(asc(subcategories.sortOrder), asc(subcategories.name));
}

export async function getPublicKnowledgeBaseEntries(collegeId: number, subcategoryId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({ entry: knowledgeBaseEntries }).from(knowledgeBaseEntries).innerJoin(subcategories, eq(knowledgeBaseEntries.subcategoryId, subcategories.id)).innerJoin(categories, eq(subcategories.categoryId, categories.id)).where(and(eq(categories.collegeId, collegeId), eq(subcategories.id, subcategoryId), eq(categories.isActive, true), eq(subcategories.isActive, true), eq(knowledgeBaseEntries.isActive, true))).orderBy(asc(knowledgeBaseEntries.sortOrder), asc(knowledgeBaseEntries.id));
  if (!rows.length) return [];
  const entryIds = rows.map(row => row.entry.id);
  const photos = await db.select().from(knowledgeBaseImages).where(inArray(knowledgeBaseImages.entryId, entryIds)).orderBy(asc(knowledgeBaseImages.sortOrder), asc(knowledgeBaseImages.id));
  const photosByEntry = new Map<number, typeof photos>();
  for (const photo of photos) photosByEntry.set(photo.entryId, [...(photosByEntry.get(photo.entryId) ?? []), photo]);
  return rows.map(row => ({ entry: { ...row.entry, images: photosByEntry.get(row.entry.id) ?? [] } }));
}

export async function searchPublicHelp(collegeId: number, query: string) {
  const db = await getDb();
  if (!db) return [];
  const term = `%${query.trim()}%`;
  const [topicMatches, questionMatches] = await Promise.all([
    db.select({ id: categories.id, name: categories.name, description: categories.description }).from(categories).where(and(eq(categories.collegeId, collegeId), eq(categories.isActive, true), or(like(categories.name, term), like(categories.description, term))!)).orderBy(asc(categories.sortOrder), asc(categories.name)).limit(4),
    db.select({ id: knowledgeBaseEntries.id, question: knowledgeBaseEntries.question, answer: knowledgeBaseEntries.answer, imageUrl: knowledgeBaseEntries.imageUrl, categoryName: categories.name, subcategoryName: subcategories.name }).from(knowledgeBaseEntries).innerJoin(subcategories, eq(knowledgeBaseEntries.subcategoryId, subcategories.id)).innerJoin(categories, eq(subcategories.categoryId, categories.id)).where(and(eq(categories.collegeId, collegeId), eq(knowledgeBaseEntries.isActive, true), eq(subcategories.isActive, true), eq(categories.isActive, true), or(like(knowledgeBaseEntries.question, term), like(knowledgeBaseEntries.answer, term), like(subcategories.name, term), like(categories.name, term))!)).orderBy(asc(knowledgeBaseEntries.sortOrder), asc(knowledgeBaseEntries.id)).limit(6),
  ]);
  return [...topicMatches.map(item => ({ kind: "topic" as const, id: item.id, title: item.name, detail: item.description || "Campus help topic" })), ...questionMatches.map(item => ({ kind: "question" as const, id: item.id, title: item.question, detail: `${item.categoryName} · ${item.subcategoryName}`, answer: item.answer, imageUrl: item.imageUrl }))];
}

export async function getRelatedPublicKnowledgeBaseEntries(collegeId: number, entryId: number) {
  const db = await getDb();
  if (!db) return [];
  const [selected] = await db.select({ id: knowledgeBaseEntries.id, question: knowledgeBaseEntries.question, answer: knowledgeBaseEntries.answer }).from(knowledgeBaseEntries).innerJoin(subcategories, eq(knowledgeBaseEntries.subcategoryId, subcategories.id)).innerJoin(categories, eq(subcategories.categoryId, categories.id)).where(and(eq(knowledgeBaseEntries.id, entryId), eq(categories.collegeId, collegeId), eq(categories.isActive, true), eq(subcategories.isActive, true), eq(knowledgeBaseEntries.isActive, true))).limit(1);
  if (!selected) return [];
  const importantTerms = relatedKeywords(`${selected.question} ${selected.answer}`);
  if (!importantTerms.length) return [];
  const candidates = await db.select({ id: knowledgeBaseEntries.id, question: knowledgeBaseEntries.question, answer: knowledgeBaseEntries.answer, categoryId: categories.id, categoryName: categories.name, subcategoryId: subcategories.id, subcategoryName: subcategories.name, sortOrder: knowledgeBaseEntries.sortOrder }).from(knowledgeBaseEntries).innerJoin(subcategories, eq(knowledgeBaseEntries.subcategoryId, subcategories.id)).innerJoin(categories, eq(subcategories.categoryId, categories.id)).where(and(eq(categories.collegeId, collegeId), eq(categories.isActive, true), eq(subcategories.isActive, true), eq(knowledgeBaseEntries.isActive, true))).limit(120);

  return candidates
    .filter(candidate => candidate.id !== entryId)
    .map(candidate => {
      const candidateTerms = new Set(relatedKeywords(`${candidate.question} ${candidate.answer}`));
      const score = importantTerms.reduce((total, term) => total + (candidateTerms.has(term) ? 1 : 0), 0);
      return { ...candidate, score };
    })
    .filter(candidate => candidate.score > 0)
    .sort((left, right) => right.score - left.score || Number(left.sortOrder) - Number(right.sortOrder) || left.id - right.id)
    .slice(0, 2)
    .map(({ score: _score, sortOrder: _sortOrder, ...candidate }) => candidate);
}

export async function getAdminComplaints(collegeId: number, input: { status?: "open" | "in_progress" | "resolved" | "closed" | "rejected"; categoryId?: number; requesterType?: "public" | "student"; search?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(complaints.collegeId, collegeId)];
  if (input.status) conditions.push(eq(complaints.status, input.status));
  if (input.categoryId) conditions.push(eq(complaints.categoryId, input.categoryId));
  if (input.requesterType === "public") conditions.push(sql`${complaints.studentId} is null`);
  if (input.requesterType === "student") conditions.push(sql`${complaints.studentId} is not null`);
  if (input.search?.trim()) { const term = `%${input.search.trim()}%`; conditions.push(or(like(complaints.trackingId, term), like(complaints.subject, term), like(complaints.contactName, term))!); }
  return db.select({ complaint: complaints, categoryName: categories.name, subcategoryName: subcategories.name, studentId: studentAccounts.id, studentName: studentAccounts.name, studentEmail: studentAccounts.email }).from(complaints).leftJoin(categories, eq(complaints.categoryId, categories.id)).leftJoin(subcategories, eq(complaints.subcategoryId, subcategories.id)).leftJoin(studentAccounts, eq(complaints.studentId, studentAccounts.id)).where(and(...conditions)).orderBy(desc(complaints.createdAt));
}

export async function getAdminStats(collegeId: number) {
  const db = await getDb();
  const empty = { total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0, categoryBreakdown: [] as { name: string; total: number }[] };
  if (!db) return empty;
  const [totals] = await db.select({ total: count(), open: sql<number>`coalesce(sum(case when ${complaints.status} = 'open' then 1 else 0 end), 0)`, inProgress: sql<number>`coalesce(sum(case when ${complaints.status} = 'in_progress' then 1 else 0 end), 0)`, resolved: sql<number>`coalesce(sum(case when ${complaints.status} = 'resolved' then 1 else 0 end), 0)`, closed: sql<number>`coalesce(sum(case when ${complaints.status} = 'closed' then 1 else 0 end), 0)` }).from(complaints).where(eq(complaints.collegeId, collegeId));
  const categoryBreakdown = await db.select({ name: categories.name, total: count(complaints.id) }).from(categories).leftJoin(complaints, and(eq(complaints.categoryId, categories.id), eq(complaints.collegeId, collegeId))).where(eq(categories.collegeId, collegeId)).groupBy(categories.id, categories.name).orderBy(desc(count(complaints.id))).limit(6);
  return { ...totals, categoryBreakdown: categoryBreakdown.map(item => ({ name: item.name, total: Number(item.total) })) };
}
