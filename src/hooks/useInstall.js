import { useEffect, useState } from "react";

let deferred = null; // evento beforeinstallprompt guardado para usarlo desde Ajustes
let started = false;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

/** Llamar una vez al arrancar (main.jsx): el navegador dispara el evento antes de que exista Ajustes. */
export function captureInstallPrompt() {
  if (started) return;
  started = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });
}

const isStandalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export default function useInstall() {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  const install = async () => {
    if (!deferred) return false;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    emit();
    return outcome === "accepted";
  };
  return { installed: isStandalone(), canInstall: !!deferred, ios: isIOS(), install };
}   