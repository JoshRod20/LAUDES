/** Cifrado con el que se muestran los acordes: "es" (Do Re Mi…) o "en" (C D E…). Se recuerda en el dispositivo. */
const KEY = "coro.notation";
const listeners = new Set();

let current = "es";
try {
  const saved = localStorage.getItem(KEY);
  if (saved === "es" || saved === "en") current = saved;
} catch {
  /* sin almacenamiento: se usa el valor por defecto */
}

export const getNotation = () => current;

export function setNotation(n) {
  if ((n !== "es" && n !== "en") || n === current) return;
  current = n;
  try {
    localStorage.setItem(KEY, n);
  } catch {
    /* no se pudo guardar; igual se aplica en esta sesión */
  }
  listeners.forEach((l) => l());
}

export const subscribeNotation = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
