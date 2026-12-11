import { useCallback, useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";
import { useConfirm } from "../context/ToastContext";

/**
 * Avisa antes de salir de una pantalla con cambios sin guardar.
 *  dirty  true si hay cambios sin guardar
 *  save   async () => boolean. Guarda SIN navegar; true si se guardó
 * Devuelve { allowLeave }: llámalo justo antes de navegar después de guardar tú mismo.
 */
export default function useUnsavedGuard(dirty, save) {
  const ask = useConfirm();
  const skip = useRef(false);
  const saveRef = useRef(save);
  saveRef.current = save;

  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !skip.current &&
      currentLocation.pathname + currentLocation.search !==
        nextLocation.pathname + nextLocation.search,
    [dirty],
  );
  const blocker = useBlocker(shouldBlock);
  const blockerRef = useRef(blocker);
  blockerRef.current = blocker;

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    (async () => {
      const r = await ask({
        title: "Hay cambios sin guardar",
        message: "Si sales ahora, se perderán los cambios que hiciste.",
        choices: [
          { id: "save", label: "Guardar", primary: true },
          { id: "discard", label: "Descartar cambios", danger: true },
          { id: "stay", label: "Seguir editando" },
        ],
      });
      const b = blockerRef.current;
      if (r === "discard") {
        skip.current = true;
        b.proceed?.();
      } else if (r === "save") {
        const ok = await saveRef.current?.();
        if (ok) {
          skip.current = true;
          b.proceed?.();
        } else b.reset?.();
      } else b.reset?.(); // "Seguir editando", Escape o tocar fuera
    })();
  }, [blocker.state, ask]);

  // Cerrar o recargar la pestaña: el navegador muestra su propio aviso.
  useEffect(() => {
    if (!dirty) return;
    const h = (e) => {
      if (skip.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  return {
    allowLeave: () => {
      skip.current = true;
    },
  };
}
