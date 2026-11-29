import { useEffect } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { useToast } from "../../context/ToastContext";

/** Avisa cuando hay una versión nueva y deja que el usuario elija cuándo actualizar. */
export default function UpdatePrompt() {
  const toast = useToast();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Busca versiones nuevas cada hora mientras la app está abierta.
      if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    },
  });

  useEffect(() => {
    if (!needRefresh) return;
    toast({
      type: "info",
      title: "Nueva versión disponible",
      text: "Actualiza cuando termines lo que estás haciendo.",
      sticky: true,
      action: { label: "Actualizar", onClick: () => updateServiceWorker(true) },
    });
  }, [needRefresh, toast, updateServiceWorker]);

  return null;
}