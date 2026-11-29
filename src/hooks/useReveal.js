import { useEffect } from "react";

const SEL = "main .card, main .songcard";
const STAGGER = 55; // ms entre una tarjeta y la siguiente que aparecen juntas
const MAX_STEPS = 8; // la cascada no pasa de ~0,45 s, aunque aparezcan muchas a la vez

/**
 * Animación de aparición de las tarjetas (`.card` y las de cantos).
 *  - Las que ya están en pantalla al entrar aparecen en cascada.
 *  - Las demás aparecen cuando se llega a ellas con el scroll.
 *  - También las que llegan después (los datos de Firestore, un filtro, una búsqueda).
 * `ref` es el contenedor de la pantalla; `key` (la ruta) reinicia el efecto al cambiar de pantalla.
 * Si la persona pidió menos movimiento, o el navegador no tiene IntersectionObserver, no hace nada
 * y las tarjetas se ven normales.
 */
export default function useReveal(ref, key) {
  useEffect(() => {
    const root = ref.current;
    if (
      !root ||
      !("IntersectionObserver" in window) ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const seen = new WeakSet();
    const timers = new Set();

    const io = new IntersectionObserver(
      (entries) => {
        let n = 0;
        for (const e of entries) {
          const el = e.target;
          if (e.isIntersecting) {
            io.unobserve(el);
            const delay = Math.min(n++, MAX_STEPS) * STAGGER;
            el.style.setProperty("--rv-d", `${delay}ms`);
            el.classList.add("rv-in");
            // Al terminar se quitan las clases para no dejar estilos de la animación en la tarjeta
            const t = setTimeout(() => {
              timers.delete(t);
              el.classList.remove("rv", "rv-in");
              el.style.removeProperty("--rv-d");
            }, delay + 1000);
            timers.add(t);
          } else if (e.boundingClientRect.bottom < 0) {
            // Quedó arriba de lo que se ve (la pantalla se abrió ya desplazada): se muestra sin animar
            io.unobserve(el);
            el.classList.remove("rv");
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );

    const add = (el) => {
      if (seen.has(el)) return;
      seen.add(el);
      el.classList.add("rv");
      io.observe(el);
    };
    const scan = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches(SEL)) add(node);
      node.querySelectorAll(SEL).forEach(add);
    };

    scan(root);
    const mo = new MutationObserver((list) =>
      list.forEach((m) => m.addedNodes.forEach(scan)),
    );
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [ref, key]);
}
