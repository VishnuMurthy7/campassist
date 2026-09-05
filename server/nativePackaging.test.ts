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

  it("keeps administrator access blocked for mobile browsers and the native Android container", () => {
    const mobileGuard = fromRoot("../client/src/hooks/useMobile.tsx");
    const layout = fromRoot("../client/src/components/DashboardLayout.tsx");

    expect(mobileGuard).toContain("isNativeCampAssistContainer");
    expect(mobileGuard).toContain("setIsMobile(isNativeCampAssistContainer() || window.innerWidth < DESKTOP_REQUIRED_BREAKPOINT)");
    expect(mobileGuard).not.toContain("!isNativeCampAssistContainer()");
    expect(layout).toContain("if (isMobile) return");
    expect(layout).toContain("not available on phones or tablets");
  });

  it("uses campassist as the installed Android app name without changing its package identity", () => {
    const config = fromRoot("../capacitor.config.ts");
    const strings = fromRoot("../android/app/src/main/res/values/strings.xml");

    expect(config).toContain('appName: "CampAssist"');
    expect(strings).toContain('<string name="app_name">CampAssist</string>');
    expect(strings).toContain('<string name="title_activity_main">CampAssist</string>');
    expect(strings).toContain('<string name="package_name">space.manus.campassist</string>');
  });

  it("lets Android system Back navigate WebView history before exiting", () => {
    const activity = fromRoot("../android/app/src/main/java/space/manus/campassist/MainActivity.java");

    expect(activity).toContain("OnBackPressedCallback");
    expect(activity).toContain("getOnBackPressedDispatcher().addCallback");
    expect(activity).toContain("handleOnBackPressed()");
    expect(activity).toContain("webView.canGoBack()");
    expect(activity).toContain("webView.goBack()");
    expect(activity).toContain("finish()");
    expect(activity).toContain('"Press back again to exit"');
    expect(activity).toContain("EXIT_CONFIRMATION_WINDOW_MS = 2000L");
    expect(activity).toContain("Toast.makeText");
    expect(activity).toContain("if (backPressedOnce)");
  });

  it("downloads the verified Android APK from the public install control while preserving browser guidance elsewhere", () => {
    const installControl = fromRoot("../client/src/components/InstallCampAssist.tsx");

    expect(installControl).toContain('ANDROID_APK_URL = "/api/download/CampAssist.apk"');
    expect(installControl).toContain("/Android/i.test(navigator.userAgent)");
    expect(installControl).toContain('const ANDROID_APK_FILENAME = "CampAssist.apk"');
    expect(installControl).toContain("download.download = ANDROID_APK_FILENAME");
    expect(installControl).toContain("download.click()");
    expect(installControl).toContain("CampAssist works in any modern browser");
    expect(installControl).toContain("Share → Add to Home Screen");
    expect(installControl).toContain("On other phones, tablets, and computers");
    expect(installControl).toContain("isInstalled || isNativeContainer");

    const storageProxy = fromRoot("../server/_core/storageProxy.ts");
    expect(storageProxy).toContain('app.get("/api/download/CampAssist.apk"');
    expect(storageProxy).toContain('filename="${APK_DOWNLOAD_NAME}"');
    expect(storageProxy).toContain('const APK_DOWNLOAD_NAME = "CampAssist.apk"');
  });
});
