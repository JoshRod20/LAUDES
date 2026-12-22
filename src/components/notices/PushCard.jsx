import { useEffect, useState } from "react";
import { useToast } from "../../context/ToastContext";
import useInstall from "../../hooks/useInstall";
import {
  disablePush,
  enablePush,
  onPushChange,
  pushEnabled,
  pushSupported,
  testPush,
} from "../../lib/push";

/** Activar o quitar las notificaciones en este dispositivo. Con hideWhenOn solo invita a activarlas. */
export default function PushCard({ hideWhenOn = false }) {
  const toast = useToast();
  const { ios, installed } = useInstall();
  const [on, setOn] = useState(pushEnabled);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  useEffect(() => onPushChange(() => setOn(pushEnabled())), []);

  const supported = pushSupported();
  const needsInstall = ios && !installed; // en iPhone solo funcionan con la app instalada
  const blocked = supported && Notification.permission === "denied";
  if (hideWhenOn && (on || blocked || (!supported && !needsInstall)))
    return null;

  const toggle = async () => {
    setBusy(true);
    try {
      await (on ? disablePush() : enablePush());
      toast(on ? "Notificaciones desactivadas" : "Notificaciones activadas");
    } catch (e) {
      toast(
        e.message === "denied"
          ? "No diste permiso para las notificaciones"
          : `No se pudo completar: ${e.message}`,
      );
    }
    setBusy(false);
  };

  const test = async () => {
    setBusy(true);
    setResult("Probando…");
    try {
      setResult(await testPush());
    } catch (e) {
      setResult(`No se pudo probar: ${e.message}`);
    }
    setBusy(false);
  };

  return (
    <div className="card set">
      <div className="set-tx">
        <b>Notificaciones</b>
        <div className="mu">
          {needsInstall
            ? "En iPhone primero agrega la app a la pantalla de inicio (Compartir → «Agregar a pantalla de inicio») y ábrela desde ahí."
            : !supported
              ? "Este navegador no permite notificaciones."
              : blocked
                ? "Están bloqueadas. Permítelas en los ajustes del navegador o del teléfono."
                : "Recibe avisos y actividades aunque la app esté cerrada."}
        </div>
      </div>
      {supported && !needsInstall && !blocked && (
        <button
          type="button"
          className={on ? "btn alt" : "btn"}
          onClick={toggle}
          disabled={busy}
        >
          {on ? "Desactivar" : "Activar"}
        </button>
      )}
      {on && !hideWhenOn && (
        <button type="button" className="btn" onClick={test} disabled={busy}>
          Probar
        </button>
      )}
      {on && result && (
        <div className="mu" role="status">
          {result}
        </div>
      )}
    </div>
  );
}
