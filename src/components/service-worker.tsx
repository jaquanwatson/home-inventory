"use client";

import { useEffect } from "react";

/** Registers /sw.js in production. Service workers need HTTPS (or localhost), e.g. Tailscale Serve. */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("Service worker registration failed", err));
  }, []);
  return null;
}
