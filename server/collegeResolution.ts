export type CollegeCandidate = {
  id: number;
  name: string;
  code: string;
  location?: string | null;
  description?: string | null;
};

function normaliseCollegeName(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

/** Resolves a submitted college name or code without supporting partial-match discovery. */
export function findExactCollegeMatch<T extends CollegeCandidate>(query: string, candidates: readonly T[]) {
  const submitted = query.trim();
  if (!submitted) return null;

  const submittedName = normaliseCollegeName(submitted);
  return candidates.find(candidate => candidate.code === submitted || normaliseCollegeName(candidate.name) === submittedName) ?? null;
}
