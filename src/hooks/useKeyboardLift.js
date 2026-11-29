import { useEffect } from "react";

/**
 * Al enfocar un campo dentro de `rootRef`, lo sube por encima del teclado del celular.
 * Publica la altura del teclado como --kb en ese contenedor (0px si no hay teclado).
 */
export default function useKeyboardLift(rootRef) {
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const vv = window.visualViewport;
    let timer;

    const isField = (n) => n?.matches?.("input, textarea, select");
    const setKb = () => {
      const kb = vv
        ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
        : 0;
      el.style.setProperty("--kb", `${Math.round(kb)}px`);
    };
    // Espera a que el teclado termine de abrirse antes de centrar el campo.
    const lift = (target) => {
      clearTimeout(timer);
      timer = setTimeout(
        () => target.scrollIntoView({ block: "center", behavior: "smooth" }),
        320,
      );
    };

    const onFocusIn = (e) => {
      if (!isField(e.target)) return;
      setKb();
      lift(e.target);
    };
    const onFocusOut = () => {
      clearTimeout(timer);
      setTimeout(setKb, 150); // cuando el teclado ya se cerró
    };
    const onResize = () => {
      setKb();
      const a = document.activeElement;
      if (a && el.contains(a) && isField(a)) lift(a);
    };

    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    vv?.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      vv?.removeEventListener("resize", onResize);
      el.style.removeProperty("--kb");
    };
  }, [rootRef]);
}
