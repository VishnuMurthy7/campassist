import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("mobile administrator access block — native Android container", () => {
  it("treats the native CampAssist Android container as a mobile device for administrator access purposes", () => {
    const guard = readFileSync(new URL("../client/src/hooks/useMobile.tsx", import.meta.url), "utf8");
    expect(guard).toContain("isNativeCampAssistContainer() || window.innerWidth < DESKTOP_REQUIRED_BREAKPOINT");
    expect(guard).not.toContain("!isNativeCampAssistContainer()");
  });

  it("shows the desktop-only access block inside the administrator layout when isMobile is true", () => {
    const layout = readFileSync(new URL("../client/src/components/DashboardLayout.tsx", import.meta.url), "utf8");
    expect(layout).toContain("if (isMobile) return");
    expect(layout).toContain("not available on phones or tablets");
  });
});
