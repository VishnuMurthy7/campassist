import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findExactCollegeMatch } from "./collegeResolution";

const colleges = [
  { id: 1, name: "North Valley College", code: "NoR7hVal9X" },
  { id: 2, name: "South Valley College", code: "SoU4hVal8Z" },
];

describe("private college entry resolution", () => {
  it("resolves only an exact submitted college name or exact mixed-case code", () => {
    expect(findExactCollegeMatch("north valley college", colleges)?.id).toBe(1);
    expect(findExactCollegeMatch(" NoR7hVal9X ", colleges)?.id).toBe(1);
    expect(findExactCollegeMatch("nor7hval9x", colleges)).toBeNull();
  });

  it("never treats a partial name or code as a college match", () => {
    expect(findExactCollegeMatch("North", colleges)).toBeNull();
    expect(findExactCollegeMatch("Val", colleges)).toBeNull();
    expect(findExactCollegeMatch("NoR7h", colleges)).toBeNull();
  });

  it("keeps the public entry page free of live search results and submits through the resolver", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");

    expect(home).not.toContain("trpc.colleges.search");
    expect(home).toContain("trpc.colleges.resolve.useQuery");
    expect(home).toContain('setEntryMessage("No colleges found.")');
    expect(home).toContain('type="submit"');
  });
});

