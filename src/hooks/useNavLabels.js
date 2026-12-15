import { useSyncExternalStore } from "react";

/** Mostrar u ocultar el texto de los botones del menú. Se recuerda en el dispositivo. */
const KEY = "coro.navLabels";
const listeners = new Set();

let visible = true;
try {
  visible = localStorage.getItem(KEY) !== "off";
} catch {
  /* sin almacenamiento: se muestra el texto */
}

const get = () => visible;

/** El CSS (nav.css) reacciona al atributo data-navlabels de <html>. */
const apply = () => {
  if (visible) delete document.documentElement.dataset.navlabels;
  else document.documentElement.dataset.navlabels = "off";
};

/** Aplica la preferencia guardada. Llamar al arrancar, antes de pintar la app. */
export const applyStoredNavLabels = apply;

export function setNavLabels(show) {
  visible = Boolean(show);
  apply();
  try {
    localStorage.setItem(KEY, visible ? "on" : "off");
  } catch {
    /* no se pudo guardar; igual se aplica en esta sesión */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** const [show, setShow] = useNavLabels();  →  true | false */
export default function useNavLabels() {
  const show = useSyncExternalStore(subscribe, get, get);
  return [show, setNavLabels];
}
