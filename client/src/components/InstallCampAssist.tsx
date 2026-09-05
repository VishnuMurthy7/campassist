import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const ANDROID_APK_URL = "/api/download/CampAssist.apk";
const ANDROID_APK_FILENAME = "CampAssist.apk";

export function InstallCampAssist() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isNativeContainer, setIsNativeContainer] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);
    setIsAndroid(/Android/i.test(navigator.userAgent));
    setIsIos(/iPhone|iPad|iPod/i.test(navigator.userAgent));
    setIsNativeContainer(/CampAssistNative\/1\.0/.test(navigator.userAgent));

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  const install = async () => {
    if (isAndroid) {
      const download = document.createElement("a");
      download.href = ANDROID_APK_URL;
      download.download = ANDROID_APK_FILENAME;
      download.rel = "noopener";
      document.body.appendChild(download);
      download.click();
      download.remove();
      return;
    }

    if (!installPrompt) {
      setShowGuide(true);
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setIsInstalled(true);
    setInstallPrompt(null);
  };

  if (isInstalled || isNativeContainer) return null;

  return (
    <>
      <Button type="button" variant="ghost" size="icon" onClick={install} className="text-[#102a43] hover:bg-[#e9ece7] md:hidden" aria-label={isAndroid ? "Download CampAssist Android APK" : "Install CampAssist"} title={isAndroid ? "Download Android APK" : "Install CampAssist"}>
        <Download className="h-4 w-4" />
      </Button>
      <Button type="button" variant="outline" onClick={install} className="hidden gap-2 border-[#102a43]/15 bg-white text-[#102a43] hover:bg-[#e9ece7] md:flex">
        <Smartphone className="h-4 w-4" />
        {isAndroid ? "Download APK" : "Install app"}
      </Button>

      <Dialog open={showGuide} onOpenChange={setShowGuide}>
        <DialogContent className="max-w-md bg-[#f7f6f2] text-[#102a43]">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{isIos ? "Add CampAssist to your Home Screen" : "Use CampAssist in your browser"}</DialogTitle>
            <DialogDescription className="text-[#486581]">CampAssist works in any modern browser. You can also install the browser app where supported.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-2 pl-5 text-sm leading-6 text-[#486581]">
            <li>Continue using this site in your preferred browser to access help, submissions, and request tracking.</li>
            <li>On Android, use this page’s Install app button to download the native CampAssist APK. On iPhone or iPad, use Safari’s <strong className="text-[#102a43]">Share → Add to Home Screen</strong> option.</li>
            <li>On other phones, tablets, and computers, use the browser menu to choose <strong className="text-[#102a43]">Install app</strong> or <strong className="text-[#102a43]">Add to Home screen</strong> where supported.</li>
          </ol>
          <p className="rounded-lg border border-[#b8891d]/25 bg-[#fff8e5] p-3 text-xs leading-5 text-[#684f18]">Administrator accounts remain available only on desktop or laptop systems, as required for secure content management.</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
