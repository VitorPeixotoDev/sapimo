"use client";

import { useEffect } from "react";
import { ensureDesktopInstallListener } from "@/lib/pwa/desktop-install";

ensureDesktopInstallListener();

export function RegisterServiceWorker() {
  useEffect(() => {
    ensureDesktopInstallListener();
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      });
      return;
    }

    void navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
  }, []);

  return null;
}
