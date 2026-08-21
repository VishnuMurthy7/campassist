import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "space.manus.campassist",
  appName: "CampAssist",
  webDir: "dist/public",
  server: {
    url: "https://campassist-3jxcx4fk.manus.space",
    cleartext: false,
    allowNavigation: ["campassist-3jxcx4fk.manus.space"],
  },
  android: {
    appendUserAgent: "CampAssistNative/1.0",
    allowMixedContent: false,
  },
};

export default config;
