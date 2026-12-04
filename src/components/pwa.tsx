"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function PwaRegister() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const register = () => navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      if (document.readyState === "complete") void register();
      else window.addEventListener("load", register, { once: true });
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const updateOnline = () => setOffline(!navigator.onLine);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    updateOnline();
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  if (offline) {
    return (
      <div className="fixed inset-x-3 bottom-20 z-50 rounded-xl border border-coral/30 bg-coral-soft/95 px-3 py-2 text-xs text-ink shadow-lg backdrop-blur lg:bottom-4 lg:start-auto lg:end-4 lg:w-80">
        You are offline. Cached pages and static lesson content remain available; progress submits when you reconnect.
      </div>
    );
  }

  if (!installEvent || dismissed) return null;

  return (
    <div className="fixed inset-x-3 bottom-20 z-50 flex items-center gap-2 rounded-xl border border-ink/10 bg-ivory/95 px-3 py-2 shadow-lg backdrop-blur lg:bottom-4 lg:start-auto lg:end-4 lg:w-96">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">Install MOVA</p>
        <p className="text-[0.68rem] text-ink-muted">Faster access, offline shell and a home-screen icon.</p>
      </div>
      <button
        type="button"
        onClick={async () => {
          await installEvent.prompt();
          setInstallEvent(null);
        }}
        className="mova-btn mova-btn-primary !px-3 !py-1.5 !text-[0.72rem]"
      >
        Install
      </button>
      <button type="button" onClick={() => setDismissed(true)} className="text-[0.7rem] font-semibold text-ink-muted" aria-label="Dismiss install prompt">
        Later
      </button>
    </div>
  );
}
