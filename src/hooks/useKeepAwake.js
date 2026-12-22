import { useEffect, useSyncExternalStore } from "react";

/**
 * Mantiene la pantalla encendida mientras la app está abierta y a la vista (API Screen Wake Lock).
 * Se puede apagar en Ajustes; la preferencia se recuerda en el dispositivo.
 */
const KEY = "coro.keepAwake";
const listeners = new Set();

let enabled = true; // por defecto, activado
try {
  enabled = localStorage.getItem(KEY) !== "off";
} catch {
  /* sin almacenamiento: queda activado */
}

/** ¿Este navegador permite mantener la pantalla encendida? */
export const keepAwakeSupported = () =>
  typeof navigator !== "undefined" && "wakeLock" in navigator;

export function setKeepAwake(on) {
  enabled = Boolean(on);
  try {
    localStorage.setItem(KEY, enabled ? "on" : "off");
  } catch {
    /* no se pudo guardar; igual se aplica en esta sesión */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const get = () => enabled;

/** const [on, setOn] = useKeepAwakePref();  →  para el interruptor de Ajustes */
export function useKeepAwakePref() {
  return [useSyncExternalStore(subscribe, get, get), setKeepAwake];
}

/** Llamar una sola vez, en App. */
export default function useKeepAwake() {
  const on = useSyncExternalStore(subscribe, get, get);

  useEffect(() => {
    if (!on || !keepAwakeSupported()) return;
    let lock = null,
      done = false,
      asking = false;

    const acquire = async () => {
      // El sistema lo suelta al ocultar la app: se vuelve a pedir al regresar
      if (done || asking || document.visibilityState !== "visible") return;
      if (lock && !lock.released) return;
      asking = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (done) {
          next.release().catch(() => {});
        } else {
          lock = next;
          // Al ocultar la app o apagar la pantalla, el sistema lo suelta solo
          next.addEventListener("release", () => {
            if (lock === next) lock = null;
          });
        }
      } catch {
        /* sin permiso o batería baja: se reintenta con el siguiente toque */
      } finally {
        asking = false;
      }
    };

    acquire();
    document.addEventListener("visibilitychange", acquire);
    window.addEventListener("pointerdown", acquire, { passive: true });
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", acquire);
      window.removeEventListener("pointerdown", acquire);
      lock?.release().catch(() => {});
    };
  }, [on]);
}
