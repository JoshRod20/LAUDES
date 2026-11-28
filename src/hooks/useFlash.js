import { useCallback, useMemo, useState } from "react";
import { flashCandidates } from "../lib/flash";

const KEY = "coro_seen";
const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};

/** Olvida qué avisos ya se vieron: volverán a aparecer en Inicio al reabrir la app. */
export const resetSeen = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
};

/**
 * Avisos pendientes: actividades y avisos nuevos (o cercanos) que la persona todavía no vio en Inicio.
 * Inicio los muestra y llama a markSeen: desde ese momento no vuelven a salir (ni al refrescar ni al reabrir la app).
 * Los que llegan mientras la persona está en otra pantalla quedan pendientes hasta que entre a Inicio.
 */
export default function useFlash(events, notices, ready) {
  const [seen, setSeen] = useState(readSeen);
  const candidates = useMemo(
    () => (ready ? flashCandidates(events, notices) : []),
    [events, notices, ready],
  );
  const pending = useMemo(
    () => candidates.filter((c) => !seen[c.key]),
    [candidates, seen],
  );

  const markSeen = useCallback(
    (keys) => {
      if (!keys.length) return;
      const valid = new Set(candidates.map((c) => c.key));
      const cur = readSeen();
      keys.forEach((k) => {
        cur[k] = 1;
      });
      const next = Object.fromEntries(
        Object.keys(cur)
          .filter((k) => valid.has(k))
          .map((k) => [k, 1]),
      );
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* almacenamiento lleno */
      }
      setSeen((s) => {
        const n = { ...s };
        keys.forEach((k) => {
          n[k] = 1;
        });
        return n;
      });
    },
    [candidates],
  );

  return { pending, markSeen };
}
