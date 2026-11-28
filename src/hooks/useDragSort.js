import { useLayoutEffect, useRef, useState } from "react";

const EASE = "cubic-bezier(.2,.8,.2,1)";
const ms = n => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : n);
const currentY = el => { const t = getComputedStyle(el).transform; return t && t !== "none" ? new DOMMatrixReadOnly(t).m42 : 0; };

/**
 * Ordenar arrastrando con un asa (mouse y táctil), con animaciones.
 *  ids     lista actual de ids, en el orden mostrado
 *  setIds  actualiza el orden mientras se arrastra
 *  onDrop  recibe el orden final al soltar (solo si cambió)
 * Devuelve { ref, start, dragging }: `ref(id)` va en cada fila y `start(id, e)` en el asa (onPointerDown).
 * - La fila arrastrada sigue al puntero.
 * - Las demás se deslizan suavemente al cambiar de lugar (FLIP).
 * - Al soltar, la fila se asienta en su sitio con una animación.
 */
export default function useDragSort({ ids, setIds, onDrop }) {
  const rows = useRef({}), prev = useRef({}), drag = useRef(null);
  const [dragging, setDragging] = useState(null);
  const ref = id => el => { if (el) rows.current[id] = el; else delete rows.current[id]; };

  /** Coloca la fila arrastrada justo donde está el puntero. */
  const follow = () => {
    const d = drag.current, el = d && rows.current[d.id];
    if (!el) return;
    const natural = el.getBoundingClientRect().top - d.ty;   // dónde estaría sin transformación
    d.ty = d.y - d.grab - natural;
    el.style.transform = `translateY(${d.ty}px)`;
  };

  // Tras cada cambio de orden: las filas que cambiaron de lugar se deslizan desde su posición anterior.
  const key = ids.join();
  useLayoutEffect(() => {
    const d = drag.current, now = {};
    for (const id of ids) {
      const el = rows.current[id];
      if (!el) continue;
      now[id] = el.offsetTop;
      if (id === d?.id || prev.current[id] == null) continue;
      const delta = prev.current[id] - el.offsetTop;
      if (!delta) continue;
      const from = currentY(el) + delta;
      el.getAnimations().forEach(a => a.cancel());
      el.animate([{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }], { duration: ms(240), easing: EASE });
    }
    prev.current = now;
    if (d) { d.pending = false; follow(); }
  }, [key]); // eslint-disable-line

  const start = (id, e) => {
    if (e.button != null && e.button !== 0) return;
    const el = rows.current[id];
    if (!el) return;
    e.preventDefault();
    const d = drag.current = { id, list: ids, y: e.clientY, grab: e.clientY - el.getBoundingClientRect().top, ty: 0, moved: false, pending: false };
    setDragging(id);
    let raf;

    const move = ev => { d.y = ev.clientY; };
    const tick = () => {
      if (d.y < 80) window.scrollBy(0, -14); else if (d.y > window.innerHeight - 80) window.scrollBy(0, 14);
      follow();
      if (!d.pending) {
        const me = rows.current[d.id], r = me.getBoundingClientRect();
        const center = r.top + r.height / 2, natural = r.top - d.ty;
        let t = 0;
        for (const i of d.list) {
          const o = rows.current[i];
          if (i === d.id || !o) continue;
          if (natural + (o.offsetTop - me.offsetTop) + o.offsetHeight / 2 < center) t++;
        }
        if (t !== d.list.indexOf(d.id)) {
          const next = d.list.filter(i => i !== d.id);
          next.splice(t, 0, d.id);
          d.list = next; d.moved = true; d.pending = true;
          setIds(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const end = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      const me = rows.current[d.id];
      if (me) {   // se asienta en su lugar con una animación
        me.style.transform = "";
        me.animate([{ transform: `translateY(${d.ty}px)` }, { transform: "translateY(0)" }], { duration: ms(220), easing: EASE });
      }
      drag.current = null;
      setDragging(null);
      if (d.moved) onDrop(d.list);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    raf = requestAnimationFrame(tick);
  };
  return { ref, start, dragging };
}