// Captures beforeinstallprompt at first paint so the install
// card can use it later; the event fires only once per load.

"use client";

import { useEffect } from "react";

// Window slot holding the deferred install event.
declare global {
  interface Window {
    efdInstallEvent?: Event;
  }
}

export default function InstallCapture() {
  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      window.efdInstallEvent = event;
      window.dispatchEvent(new Event("efd-install-ready"));
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  return null;
}
