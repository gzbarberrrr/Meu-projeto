"use client";

import { useEffect } from "react";

/** Pede ao service worker para guardar estas páginas, para abrirem sem internet. */
export function KeepOffline({ urls }: { urls: string[] }) {
  const key = urls.join("|");
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !navigator.onLine) return;
    const send = () => navigator.serviceWorker.controller?.postMessage({ type: "keep-offline", urls: key.split("|") });
    // Depois de a página carregar, para não competir com o que ela está a ver.
    const id = window.setTimeout(send, 2000);
    return () => window.clearTimeout(id);
  }, [key]);
  return null;
}
