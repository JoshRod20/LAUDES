import { useEffect, useState } from "react";

/**
 * Deslizamiento horizontal con el mouse (arrastrar o rueda), como con el dedo en el celular.
 * Uso: <div ref={useDragScroll()}>. El táctil ya lo resuelve el navegador.
 */
export default function useDragScroll() {
  const [el, ref] = useState(null);

  useEffect(() => {
    if (!el) return;
    let inicioX = 0;
    let inicioScroll = 0;
    let arrastro = false;

    const mover = (e) => {
      const d = e.clientX - inicioX;
      if (Math.abs(d) > 5) arrastro = true;
      if (arrastro) el.scrollLeft = inicioScroll - d;
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    const bajar = (e) => {
      arrastro = false;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      inicioX = e.clientX;
      inicioScroll = el.scrollLeft;
      window.addEventListener("pointermove", mover);
      window.addEventListener("pointerup", soltar);
    };
    // Si se arrastró, no cuenta como clic en el filtro
    const clic = (e) => {
      if (!arrastro) return;
      e.preventDefault();
      e.stopPropagation();
      arrastro = false;
    };
    // La rueda del mouse también desliza de lado
    const rueda = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const antes = el.scrollLeft;
      el.scrollLeft += e.deltaY;
      if (el.scrollLeft !== antes) e.preventDefault();
    };

    el.addEventListener("pointerdown", bajar);
    el.addEventListener("click", clic, true);
    el.addEventListener("wheel", rueda, { passive: false });
    return () => {
      soltar();
      el.removeEventListener("pointerdown", bajar);
      el.removeEventListener("click", clic, true);
      el.removeEventListener("wheel", rueda);
    };
  }, [el]);

  return ref;
}
