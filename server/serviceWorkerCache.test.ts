import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("CampAssist service-worker release cache", () => {
  it("uses a bumped cache namespace so a newly published application shell replaces stale assets", () => {
    const worker = readFileSync(new URL("../client/public/sw.js", import.meta.url), "utf8");

    expect(worker).toContain('const CACHE_NAME = "campassist-public-v2"');
    expect(worker).toContain("keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))");
    expect(worker).toContain("self.skipWaiting()");
    expect(worker).toContain("self.clients.claim()");
  });
});

