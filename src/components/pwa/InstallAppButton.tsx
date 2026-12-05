"use client";

import React, { useEffect, useState } from "react";
import { Smartphone, Download, CheckCircle2, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppButton({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuide(true);
    }
  }

  if (installed) {
    return (
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#176B3A]">
        <CheckCircle2 className="h-4 w-4" />
        <span>Ecogreen App Installed</span>
      </div>
    );
  }

  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1.5 border border-white/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
        >
          <Download className="h-3.5 w-3.5 text-[#8FD16A]" />
          <span>Install App</span>
        </button>
        {showGuide && <InstallGuideModal onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  return (
    <>
      <div className="border border-[#DCE3DE] bg-white p-5 flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-[#0D261C] text-[#8FD16A]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <p className="font-heading text-sm font-bold text-[#0D261C]">
              Get the Ecogreen Mobile App
            </p>
            <p className="text-xs text-[#68756D] mt-0.5">
              Install on Android or iPhone to monitor jobs, quotations, and payments anytime.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex shrink-0 items-center gap-1.5 bg-[#176B3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D261C] transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download App</span>
        </button>
      </div>
      {showGuide && <InstallGuideModal onClose={() => setShowGuide(false)} />}
    </>
  );
}

function InstallGuideModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md border border-[#DCE3DE] bg-white p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-base font-bold text-[#0D261C]">
            Install Ecogreen on Your Phone
          </h3>
          <button type="button" onClick={onClose} className="text-[#68756D] hover:text-[#0D261C]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 text-xs text-[#425048]">
          <div className="border border-[#DCE3DE] bg-[#F7F9F7] p-3.5">
            <p className="font-bold text-[#0D261C] mb-1">iPhone / iPad (Safari)</p>
            <p>1. Tap the <strong>Share</strong> icon at the bottom of Safari.</p>
            <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
            <p>3. Tap <strong>Add</strong> — the ECOgreen app icon appears on your home screen.</p>
          </div>
          <div className="border border-[#DCE3DE] bg-[#F7F9F7] p-3.5">
            <p className="font-bold text-[#0D261C] mb-1">Android (Chrome / Edge)</p>
            <p>1. Tap the browser menu (<strong>⋮</strong>) at the top right.</p>
            <p>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full bg-[#0D261C] py-2.5 text-xs font-semibold text-white"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
