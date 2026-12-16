import { useLayoutEffect, useRef, useState } from "react";

const EASE = "cubic-bezier(.2,.8,.2,1)";
const ms = (n) =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : n;
const current = (el) => {
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return { x: 0, y: 0 };
  const m = new DOMMatrixReadOnly(t);
  return { x: m.m41, y: m.m42 };
};
const move2 = (x, y) => `translate(${x}px, ${y}px)`;

/**
 * Ordenar arrastrando con un asa (mouse y táctil), con animaciones.
 *  ids     lista actual de ids, en el orden mostrado
 *  setIds  actualiza el orden mientras se arrastra
 *  onDrop  recibe el orden final al soltar (solo si cambió)
 * Devuelve { ref, start, dragging }: `ref(id)` va en cada fila y `start(id, e)` en el asa (onPointerDown).
 * - La fila arrastrada sigue al puntero. En una lista solo se mueve hacia arriba y abajo;
 *   en una cuadrícula (varias columnas) se mueve en cualquier dirección.
 * - Las demás se deslizan suavemente al cambiar de lugar (FLIP).
 * - Al soltar, la fila se asienta en su sitio con una animación.
 */
export default function useDragSort({ ids, setIds, onDrop }) {
  const rows = useRef({}),
    prev = useRef({}),
    drag = useRef(null);
  const [dragging, setDragging] = useState(null);
  const ref = (id) => (el) => {
    if (el) rows.current[id] = el;
    else delete rows.current[id];
  };

  /** Coloca la fila arrastrada justo donde está el puntero. */
  const follow = () => {
    const d = drag.current,
      el = d && rows.current[d.id];
    if (!el) return;
    const r = el.getBoundingClientRect();
    d.ty = d.y - d.grab - (r.top - d.ty); // (r - desplazamiento) = dónde estaría sin transformación
    d.tx = d.grid ? d.x - d.grabX - (r.left - d.tx) : 0;
    el.style.transform = move2(d.tx, d.ty);
  };

  // Tras cada cambio de orden: las filas que cambiaron de lugar se deslizan desde su posición anterior.
  const key = ids.join();
  useLayoutEffect(() => {
    const d = drag.current,
      now = {};
    for (const id of ids) {
      const el = rows.current[id];
      if (!el) continue;
      now[id] = { x: el.offsetLeft, y: el.offsetTop };
      if (id === d?.id || !prev.current[id]) continue;
      const dx = prev.current[id].x - el.offsetLeft,
        dy = prev.current[id].y - el.offsetTop;
      if (!dx && !dy) continue;
      const c = current(el);
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [{ transform: move2(c.x + dx, c.y + dy) }, { transform: move2(0, 0) }],
        { duration: ms(240), easing: EASE },
      );
    }
    prev.current = now;
    if (d) {
      d.pending = false;
      follow();
    }
  }, [key]); // eslint-disable-line

  const start = (id, e) => {
    if (e.button != null && e.button !== 0) return;
    const el = rows.current[id];
    if (!el) return;
    e.preventDefault();
    const box = el.getBoundingClientRect();
    // Cuadrícula: alguna otra fila está en una columna distinta
    const grid = ids.some(
      (i) =>
        rows.current[i] &&
        Math.abs(rows.current[i].offsetLeft - el.offsetLeft) > 4,
    );
    const d = (drag.current = {
      id,
      list: ids,
      grid,
      x: e.clientX,
      y: e.clientY,
      grabX: e.clientX - box.left,
      grab: e.clientY - box.top,
      tx: 0,
      ty: 0,
      moved: false,
      pending: false,
    });
    setDragging(id);
    let raf;

    const move = (ev) => {
      d.x = ev.clientX;
      d.y = ev.clientY;
    };
    const tick = () => {
      if (d.y < 80) window.scrollBy(0, -14);
      else if (d.y > window.innerHeight - 80) window.scrollBy(0, 14);
      follow();
      if (!d.pending) {
        const me = rows.current[d.id],
          r = me.getBoundingClientRect();
        const center = r.top + r.height / 2,
          natural = r.top - d.ty;
        let t = 0;
        if (d.grid) {
          // Toma el lugar de la casilla más cercana al centro de la tarjeta arrastrada
          const cx = r.left + r.width / 2,
            left = r.left - d.tx;
          let best = Infinity;
          d.list.forEach((i, n) => {
            const o = rows.current[i];
            if (!o) return;
            const dist = Math.hypot(
              left + (o.offsetLeft - me.offsetLeft) + o.offsetWidth / 2 - cx,
              natural +
                (o.offsetTop - me.offsetTop) +
                o.offsetHeight / 2 -
                center,
            );
            if (dist < best) {
              best = dist;
              t = n;
            }
          });
        } else {
          for (const i of d.list) {
            const o = rows.current[i];
            if (i === d.id || !o) continue;
            if (
              natural + (o.offsetTop - me.offsetTop) + o.offsetHeight / 2 <
              center
            )
              t++;
          }
        }
        if (t !== d.list.indexOf(d.id)) {
          const next = d.list.filter((i) => i !== d.id);
          next.splice(t, 0, d.id);
          d.list = next;
          d.moved = true;
          d.pending = true;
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
      if (me) {
        // se asienta en su lugar con una animación
        me.style.transform = "";
        me.animate(
          [{ transform: move2(d.tx, d.ty) }, { transform: move2(0, 0) }],
          { duration: ms(220), easing: EASE },
        );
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
