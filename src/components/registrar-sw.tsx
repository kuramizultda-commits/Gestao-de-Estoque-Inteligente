"use client";

import { useEffect } from "react";

/** Registra o service worker em produção (instalação na tela inicial e página sem conexão). */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sem service worker o sistema funciona normalmente; só perde a página offline.
    });
  }, []);
  return null;
}
