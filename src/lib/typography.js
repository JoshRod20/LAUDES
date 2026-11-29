/**
 * Tamaño y tipo de letra de toda la app. Se recuerda en este dispositivo.
 *  - Tamaño: porcentaje (80 a 150). Escala todo el texto, porque la app usa rem.
 *  - Fuente: "default" conserva el diseño original (Figtree + Literata en la letra de los cantos);
 *    las demás se aplican a todo el texto (menos al cuadro donde se escriben los acordes).
 */
const SIZE_KEY = "coro.textScale";
const FONT_KEY = "coro.font";

export const TEXT_SCALE = { min: 80, max: 150, step: 10, normal: 100 };

/** google: familia para pedir a Google Fonts (las que ya trae index.html no la necesitan). */
export const FONTS = [
  { id: "default", label: "Predeterminada", stack: null },
  {
    id: "figtree",
    label: "Figtree",
    stack: "Figtree, system-ui, sans-serif",
  },
  {
    id: "literata",
    label: "Literata (con serifas)",
    stack: "Literata, Georgia, serif",
  },
  {
    id: "atkinson",
    label: "Atkinson Hyperlegible",
    stack: '"Atkinson Hyperlegible", system-ui, sans-serif',
    google: "Atkinson+Hyperlegible:wght@400;700",
  },
  {
    id: "lexend",
    label: "Lexend",
    stack: "Lexend, system-ui, sans-serif",
    google: "Lexend:wght@400;600;700",
  },
  {
    id: "system",
    label: "Del dispositivo",
    stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },
];

const listeners = new Set();
const clampScale = (n) =>
  Math.min(TEXT_SCALE.max, Math.max(TEXT_SCALE.min, Math.round(n / 5) * 5));

let scale = TEXT_SCALE.normal;
let font = "default";

/** Lee lo guardado en ESTE dispositivo (no hay cuentas ni servidor: cada persona tiene lo suyo). */
function load() {
  try {
    const n = Number(localStorage.getItem(SIZE_KEY));
    scale = Number.isFinite(n) && n > 0 ? clampScale(n) : TEXT_SCALE.normal;
    const f = localStorage.getItem(FONT_KEY);
    font = FONTS.some((x) => x.id === f) ? f : "default";
  } catch {
    /* sin almacenamiento: se usan los valores por defecto */
  }
}
load();

/** Pide la fuente a Google Fonts una sola vez (el service worker la guarda para usarla sin conexión). */
function loadFont(def) {
  if (!def?.google) return;
  const id = `font-${def.id}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${def.google}&display=swap`;
  document.head.appendChild(link);
}

function apply() {
  const root = document.documentElement;
  root.style.setProperty("--text-scale", String(scale / 100));

  const def = FONTS.find((f) => f.id === font);
  if (def?.stack) {
    loadFont(def);
    root.style.setProperty("--font-app", def.stack);
    root.dataset.font = def.id;
  } else {
    root.style.removeProperty("--font-app");
    delete root.dataset.font;
  }
}

const save = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* se aplica solo en esta sesión */
  }
};

export const getTextScale = () => scale;
export const getFont = () => font;

export function setTextScale(n) {
  const next = clampScale(Number(n));
  if (next === scale) return;
  scale = next;
  save(SIZE_KEY, scale);
  apply();
  listeners.forEach((l) => l());
}

export function setFont(id) {
  if (!FONTS.some((f) => f.id === id) || id === font) return;
  font = id;
  save(FONT_KEY, font);
  apply();
  listeners.forEach((l) => l());
}

export const subscribeTypography = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Se llama al arrancar, antes de dibujar la app. */
export const applyStoredTypography = apply;

// Si se cambia en otra pestaña (o en la app instalada y el navegador comparten almacenamiento), esta se actualiza sola
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key !== SIZE_KEY && e.key !== FONT_KEY) return;
    load();
    apply();
    listeners.forEach((l) => l());
  });
