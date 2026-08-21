import { describe, expect, it } from "vitest";

describe("managed CampAssist application title", () => {
  it("serves the configured CampAssist title from the application endpoint", async () => {
    expect(process.env.VITE_APP_TITLE).toBe("CampAssist");

    const response = await fetch("http://localhost:3000/");
    expect(response.ok).toBe(true);

    const html = await response.text();
    expect(html).toContain("<title>CampAssist</title>");
  });
});
