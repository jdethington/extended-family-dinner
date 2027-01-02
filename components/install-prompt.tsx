// Install prompt card: offers home-screen installation.
// Chromium gets a one-tap install via beforeinstallprompt;
// iPhone/iPad gets Share -> Add to Home Screen instructions.
// Hidden when already installed or previously dismissed.

"use client";

import { useState, useSyncExternalStore } from "react";

// The beforeinstallprompt event, not in standard TS types.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "efd-install-dismissed";

// Browser facts that decide whether to show the card, read as
// an external store so server rendering stays hidden.
function subscribe(onChange: () => void) {
  window.addEventListener("efd-install-ready", onChange);
  return () => window.removeEventListener("efd-install-ready", onChange);
}

function getSnapshot(): string {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      (navigator as { standalone?: boolean }).standalone === true);
  if (standalone || localStorage.getItem(DISMISS_KEY)) {
    return "hidden";
  }
  if (window.efdInstallEvent) {
    return "installable";
  }
  const ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "other";
}

function getServerSnapshot(): string {
  return "hidden";
}

export default function InstallPrompt() {
  const platform = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);

  const isIos = platform === "ios";
  const installable = platform === "installable";
  if (platform === "hidden" || dismissed || (!installable && !isIos)) {
    return null;
  }

  // Remember dismissal so the card does not nag.
  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#9a3412]/30 bg-white/60 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">Install Extended Family Dinner</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="cursor-pointer rounded px-2 text-lg leading-none transition hover:bg-[#ffedd5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          ×
        </button>
      </div>
      <p className="text-sm opacity-80">
        Add it to your home screen for one-tap access, full-screen use, and
        notifications.
      </p>
      {installable ? (
        <button
          type="button"
          onClick={async () => {
            const event = window.efdInstallEvent as
              BeforeInstallPromptEvent | undefined;
            if (!event) {
              return;
            }
            await event.prompt();
            const choice = await event.userChoice;
            window.efdInstallEvent = undefined;
            if (choice.outcome === "accepted") {
              setDismissed(true);
            }
          }}
          className="cursor-pointer self-start rounded-lg bg-[#9a3412] px-4 py-2 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Install
        </button>
      ) : (
        <p className="text-sm">
          Tap <span className="font-medium">Share</span>, then{" "}
          <span className="font-medium">Add to Home Screen</span>.
        </p>
      )}
    </div>
  );
}
