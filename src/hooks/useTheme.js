import { useSyncExternalStore } from "react";

const KEY = "coro_theme";
const PAL_KEY = "coro_palette";
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

/** Paletas disponibles. swatch = [acento claro, fondo claro, acento oscuro, fondo oscuro] (solo para la vista previa). */
export const PALETTE_GROUPS = [
  ["basicas", "Básicas"],
  ["liturgicas", "Secundarias"],
];

export const PALETTES = [
  {
    id: "default",
    group: "basicas",
    label: "Predeterminado",
    swatch: ["#4B2A78", "#F3F5F9", "#4B2A78", "#0F131B"],
  },
  {
    id: "minimal",
    group: "basicas",
    label: "Minimalista",
    swatch: ["#111111", "#FFFFFF", "#F5F5F5", "#000000"],
  },
  {
    id: "rosa",
    group: "basicas",
    label: "Rosa pastel",
    swatch: ["#F2A7C3", "#FFF5F8", "#E88AAE", "#1C1118"],
  },
  {
    id: "carmesi",
    group: "basicas",
    label: "Carmesí",
    swatch: ["#A71147", "#F6F2F2", "#A71147", "#111211"],
  },
  {
    id: "fuego",
    group: "basicas",
    label: "Fuego",
    swatch: ["#F7914D", "#FFF8F1", "#F7914D", "#1A0D2B"],
  },
  {
    id: "kda-akali",
    group: "liturgicas",
    label: "Adviento",
    swatch: ["#E01E5A", "#F6F4FA", "#E01E5A", "#14111F"],
  },
  {
    id: "kda-lollipop",
    group: "liturgicas",
    label: "Gaudete",
    swatch: ["#FF4F9A", "#FFF2F7", "#FF4F9A", "#1F0F18"],
  },
  {
    id: "kda-prestige",
    group: "liturgicas",
    label: "Noche Buena",
    swatch: ["#0B6FB8", "#F3F8FF", "#38B6FF", "#0F1424"],
  },
  {
    id: "kda-lumen",
    group: "liturgicas",
    label: "Bautismo",
    swatch: ["#7AD7F0", "#F4F9FF", "#7AD7F0", "#0D1B24"],
  },
  {
    id: "cuaresma",
    group: "liturgicas",
    label: "Cuaresma",
    swatch: ["#3E1F63", "#F5F2F8", "#5B2E91", "#050407"],
  },
  {
    id: "kda-kaisa",
    group: "liturgicas",
    label: "Domingo de Ramos",
    swatch: ["#E02A29", "#F2F4F8", "#E02A29", "#0F1218"],
  },
  {
    id: "kda-evelynn",
    group: "liturgicas",
    label: "Preciosa Sangre",
    swatch: ["#C91832", "#FAF5F7", "#C91832", "#12101A"],
  },
  {
    id: "kda-gilded",
    group: "liturgicas",
    label: "Pascua",
    swatch: ["#E5B84B", "#FFFAEB", "#E5B84B", "#191612"],
  },
  {
    id: "kda-core",
    group: "liturgicas",
    label: "Pentecostés",
    swatch: ["#E6233A", "#F7F5F8", "#E6233A", "#14121A"],
  },
  {
    id: "kda-ahri",
    group: "liturgicas",
    label: "Sagrado Corazón",
    swatch: ["#D91E36", "#FFF9FA", "#D91E36", "#150F14"],
  },
  {
    id: "azul",
    group: "liturgicas",
    label: "Virgen de la Luz",
    swatch: ["#1E5AA8", "#F2F7FC", "#2F6FC4", "#0A1626"],
  },
  {
    id: "vaticano",
    group: "liturgicas",
    label: "Bandera católica",
    swatch: ["#F2C230", "#FFFDF6", "#E3B520", "#14110A"],
  },
];
const read = () =>
  document.documentElement.dataset.theme ||
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const readPalette = () => document.documentElement.dataset.palette || "default";

/** La barra del navegador (celular) toma el color de acento de la paleta y el modo actuales. */
const syncThemeColor = () => {
  const acc = getComputedStyle(document.documentElement)
    .getPropertyValue("--acc")
    .trim();
  if (acc) {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", acc);
  }
};
try {
  // Si el sistema cambia de claro a oscuro, el color de la barra también se actualiza.
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.(
    "change",
    syncThemeColor,
  );
} catch {
  /* sin matchMedia */
}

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

/** Aplica la paleta guardada. Llamar al arrancar, junto a applyStoredTheme(). */
export const applyStoredPalette = () => {
  try {
    const p = localStorage.getItem(PAL_KEY);
    if (p && PALETTES.some((x) => x.id === p && x.id !== "default")) {
      document.documentElement.dataset.palette = p;
    }
  } catch {
    /* sin almacenamiento */
  }
  // Espera a que el CSS esté aplicado para leer el color de acento.
  requestAnimationFrame(syncThemeColor);
};

export function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* se aplica en esta sesión */
  }
  syncThemeColor();
  listeners.forEach((l) => l());
}

/** id = "default" | "azul" | "vaticano" | "cuaresma" | "minimal" | "rosa" */
export function setPalette(id) {
  const root = document.documentElement;
  const isDefault = !id || id === "default";
  if (isDefault) delete root.dataset.palette;
  else root.dataset.palette = id;
  try {
    if (isDefault) localStorage.removeItem(PAL_KEY);
    else localStorage.setItem(PAL_KEY, id);
  } catch {
    /* se aplica en esta sesión */
  }
  syncThemeColor();
  emit();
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

/** const [palette, setPalette] = usePalette(). */
export function usePalette() {
  const palette = useSyncExternalStore(subscribe, readPalette, () => "default");
  return [palette, setPalette];
}
