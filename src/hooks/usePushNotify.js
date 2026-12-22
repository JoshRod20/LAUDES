import { useToast } from "../context/ToastContext";
import { notifyPublished } from "../lib/push";
import { isOffline } from "../services/firestore";

/** Notifica en segundo plano (la pantalla no espera) e informa el resultado. */
export default function usePushNotify() {
  const toast = useToast();
  return (kind, id) => {
    if (isOffline())
      toast(
        "Sin conexión: se notificará al volver internet si dejas la app abierta",
      );
    notifyPublished(kind, id)
      .then((r) =>
        toast(
          r.total
            ? `Notificación enviada a ${r.sent} de ${r.total} dispositivos`
            : "Publicado. Aún nadie activó las notificaciones",
        ),
      )
      .catch(() => toast("Se publicó, pero no se pudo enviar la notificación"));
  };
}
