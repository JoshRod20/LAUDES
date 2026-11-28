import { useSyncExternalStore } from "react";

const KEY = "coro_theme";
const listeners = new Set();
const read = () =>
  document.documentElement.dataset.theme ||
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const subscribe = (l) => {
  listeners.add(l);
  // Sin tema elegido, la app sigue al sistema: si este cambia, el botón se actualiza solo.
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener?.("change", l);
  return () => {
    listeners.delete(l);
    mq.removeEventListener?.("change", l);
  };
};

export const applyStoredTheme = () => {
  try {
    const t = localStorage.getItem(KEY);
    if (t) document.documentElement.dataset.theme = t;
  } catch {
    /* sin almacenamiento */
  }
};

export function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* se aplica en esta sesión */
  }
  listeners.forEach((l) => l());
}

/** const [dark, toggle, set] = useTheme(). Todos los botones de tema se mantienen sincronizados. */
export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "light");
  return [
    theme === "dark",
    () => setTheme(theme === "dark" ? "light" : "dark"),
    setTheme,
  ];
}
