import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("CampAssist Android installation metadata", () => {
  it("serves a standalone PWA manifest and mobile installation metadata", async () => {
    const [homeResponse, manifestResponse, serviceWorkerResponse] = await Promise.all([
      fetch("http://localhost:3000/"),
      fetch("http://localhost:3000/manifest.webmanifest"),
      fetch("http://localhost:3000/sw.js"),
    ]);

    expect(homeResponse.ok).toBe(true);
    expect(manifestResponse.ok).toBe(true);
    expect(serviceWorkerResponse.ok).toBe(true);

    const home = await homeResponse.text();
    const manifest = await manifestResponse.json() as {
      name: string;
      display: string;
      start_url: string;
      icons: Array<{ src: string; sizes: string; purpose: string }>;
    };
    const serviceWorker = await serviceWorkerResponse.text();

    expect(home).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(home).toContain('name="mobile-web-app-capable" content="yes"');
    expect(manifest.name).toBe("CampAssist");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192", purpose: "any maskable" }),
      expect.objectContaining({ sizes: "512x512", purpose: "any maskable" }),
    ]));
    expect(manifest.icons.every(icon => icon.src.includes("campassist-android-icon"))).toBe(true);
    expect(serviceWorker).toContain('url.pathname.startsWith("/api/")');
    expect(serviceWorker).toContain("request.mode === \"navigate\"");
  });

  it("offers an Android installation control with a native-prompt fallback and desktop-admin guidance", async () => {
    const source = await readFile("client/src/components/InstallCampAssist.tsx", "utf8");

    expect(source).toContain('window.addEventListener("beforeinstallprompt"');
    expect(source).toContain("await installPrompt.prompt()");
    expect(source).toContain("Install app");
    expect(source).toContain("Administrator accounts remain available only on desktop or laptop systems");
  });
});
