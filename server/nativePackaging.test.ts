import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fromRoot = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("native Android packaging", () => {
  it("targets the published CampAssist deployment with a dedicated native container marker", () => {
    const config = fromRoot("../capacitor.config.ts");

    expect(config).toContain('appName: "CampAssist"');
    expect(config).toContain('url: "https://campassist-3jxcx4fk.manus.space"');
    expect(config).toContain('appendUserAgent: "CampAssistNative/1.0"');
    expect(config).toContain('allowNavigation: ["campassist-3jxcx4fk.manus.space"]');
  });

  it("keeps browser administrator restrictions while enabling the native container workspace", () => {
    const mobileGuard = fromRoot("../client/src/hooks/useMobile.tsx");
    const layout = fromRoot("../client/src/components/DashboardLayout.tsx");

    expect(mobileGuard).toContain("isNativeCampAssistContainer");
    expect(mobileGuard).toContain("!isNativeCampAssistContainer()");
    expect(layout).toContain("native={isNativeContainer}");
    expect(layout).toContain('aria-label="Administrator navigation"');
  });
});

