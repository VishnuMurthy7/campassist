import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallCampAssist() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  const install = async () => {
    if (!installPrompt) {
      setShowGuide(true);
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setIsInstalled(true);
    setInstallPrompt(null);
  };

  if (isInstalled) return null;

  return (
    <>
      <Button type="button" variant="ghost" size="icon" onClick={install} className="text-[#102a43] hover:bg-[#e9ece7] md:hidden" aria-label="Install CampAssist on Android" title="Install CampAssist">
        <Download className="h-4 w-4" />
      </Button>
      <Button type="button" variant="outline" onClick={install} className="hidden gap-2 border-[#102a43]/15 bg-white text-[#102a43] hover:bg-[#e9ece7] md:flex">
        <Smartphone className="h-4 w-4" />
        Install app
      </Button>

      <Dialog open={showGuide} onOpenChange={setShowGuide}>
        <DialogContent className="max-w-md bg-[#f7f6f2] text-[#102a43]">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Install CampAssist</DialogTitle>
            <DialogDescription className="text-[#486581]">Add the public portal to an Android home screen for an app-like experience.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-2 pl-5 text-sm leading-6 text-[#486581]">
            <li>Open this published CampAssist site in Chrome on Android.</li>
            <li>Open Chrome’s three-dot menu and choose <strong className="text-[#102a43]">Install app</strong> or <strong className="text-[#102a43]">Add to Home screen</strong>.</li>
            <li>Open CampAssist from the new home-screen icon to browse help, submit requests, and track them.</li>
          </ol>
          <p className="rounded-lg border border-[#b8891d]/25 bg-[#fff8e5] p-3 text-xs leading-5 text-[#684f18]">Administrator accounts remain available only on desktop or laptop systems, as required for secure content management.</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
