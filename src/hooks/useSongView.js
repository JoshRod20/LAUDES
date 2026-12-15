import { useSyncExternalStore } from "react";

/**
 * Vista del canto. Se recuerdan en el dispositivo el tamaño de la letra y la opción
 * permanente de dos columnas (Ajustes). El botón del canto es temporal: manda
 * sobre Ajustes solo hasta cerrar o recargar la app.
 */
export const SIZES = [0.4, 0.5, 0.6, 0.72, 0.85, 1, 1.25, 1.55, 1.9, 2.3]; // 1 = normal

const KEYS = {
  page: "laudes_song_scale", // vista normal
  full: "laudes_fs_scale", // pantalla completa
  two: "laudes_song_two_cols",
};
// Antes la pantalla completa guardaba la posición dentro de [0.85, 1, 1.25, 1.55, 1.9, 2.3]
const OLD_FS = ["laudes_fs_size", "laudatio_fs_size"];

const storage = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* se aplica solo en esta sesión */
    }
  },
};

const validSize = (raw) => {
  const n = Number(raw);
  return SIZES.includes(n) ? n : null;
};

const oldFullSize = () => {
  const raw = OLD_FS.map((k) => storage.get(k)).find((v) => v !== null);
  if (raw === undefined) return 1;
  return [0.85, 1, 1.25, 1.55, 1.9, 2.3][Number(raw)] ?? 1;
};

let state = {
  page: validSize(storage.get(KEYS.page)) ?? 1,
  full: validSize(storage.get(KEYS.full)) ?? oldFullSize(),
  twoSaved: storage.get(KEYS.two) === "1", // opción permanente (Ajustes)
  twoTemp: null, // botón del canto: null = seguir lo que diga Ajustes
};
const listeners = new Set();

const update = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const get = () => state;
const isTwo = (s) => s.twoTemp ?? s.twoSaved;

/** Cambia la opción permanente y descarta el cambio temporal. */
function setTwoSaved(on) {
  storage.set(KEYS.two, on ? "1" : "0");
  update({ twoSaved: on, twoTemp: null });
}

/** view = "page" (vista normal) | "full" (pantalla completa). Cada una tiene su propio tamaño. */
export default function useSongView(view) {
  const s = useSyncExternalStore(subscribe, get, get);
  const size = s[view];
  const i = SIZES.indexOf(size);

  const step = (d) => {
    const next = SIZES[Math.min(SIZES.length - 1, Math.max(0, i + d))];
    storage.set(KEYS[view], String(next));
    update({ [view]: next });
  };

  return {
    size,
    two: isTwo(s),
    twoSaved: s.twoSaved,
    setTwoSaved,
    canSmaller: i > 0,
    canBigger: i < SIZES.length - 1,
    smaller: () => step(-1),
    bigger: () => step(1),
    toggleTwo: () => update({ twoTemp: !isTwo(state) }), // temporal: no se guarda
  };
}
