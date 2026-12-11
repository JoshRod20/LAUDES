import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { waitForPendingWrites } from "firebase/firestore";
import { db } from "../config/firebase";
import useOnline from "../hooks/useOnline";
import { useAuth } from "./AuthContext";

const ToastCtx = createContext(null);
const ConfirmCtx = createContext(null);

/** toast("texto") | toast("texto", "error") | toast({ title, text, type, icon, ms, sticky, action }). type: success | info | warn | error */
export const useToast = () => useContext(ToastCtx);
/**
 * const ask = useConfirm();
 * Sí/No:   if (await ask({ title, message, confirmLabel, danger })) …
 * Opciones: const r = await ask({ title, message, choices: [{ id, label, primary?, danger? }] })
 *           → devuelve el id elegido, o false si se cierra (Escape o tocar fuera).
 */
export const useConfirm = () => useContext(ConfirmCtx);

const FAIL = /no se pudo|error|denegad/i;
const WARN = /escribe|elige|selecciona|falta|completa|inv[aá]lid|incorrect/i;
const OK =
  /guardad|publicad|agregad|eliminad|actualizad|cread|instalad|cerrada|copiad|listo|movid|fijad/i;
const kindOf = (m) =>
  FAIL.test(m)
    ? "error"
    : WARN.test(m)
      ? "warn"
      : OK.test(m)
        ? "success"
        : "info";

// Aviso al perder la conexión: distinto para quien registra y para quien solo consulta.
const OFFLINE_ADMIN = {
  type: "warn",
  icon: "off",
  title: "Sin conexión",
  text: "Puedes seguir registrando. Tus cambios se guardarán cuando vuelva internet.",
  ms: 6000,
};
const OFFLINE_CHORIST = {
  type: "info",
  icon: "off",
  title: "Sin conexión",
  text: "Puedes seguir viendo los cantos y agendas que ya cargaste.",
  ms: 5000,
};

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
const ICON = {
  success: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  info: (
    <>
      <path d="M12 11v5.5" />
      <path d="M12 7.6v.01" />
    </>
  ),
  warn: (
    <>
      <path d="M12 7v6" />
      <path d="M12 16.6v.01" />
    </>
  ),
  error: <path d="M8 8l8 8M16 8l-8 8" />,
  off: (
    <>
      <path d="M3.5 3.5l17 17" />
      <path d="M5.2 12.9a9.5 9.5 0 0 1 3.1-2" />
      <path d="M10.6 7.6A13 13 0 0 1 19 10" />
      <path d="M8.5 16.4a5 5 0 0 1 7 0" />
      <path d="M12 19.6v.01" />
    </>
  ),
  trash: (
    <>
      <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
      <path d="M10.5 11v5M13.5 11v5" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6L6 18" />,
};
function Ic({ k, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...P}
    >
      {ICON[k]}
    </svg>
  );
}

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const [dlg, setDlg] = useState(null);
  const online = useOnline();
  const { isAdmin, known } = useAuth();
  const queuedAt = useRef(0);
  const hadQueued = useRef(false);
  const wasOnline = useRef(online);
  const offlineShown = useRef(false);

  const dismiss = useCallback(
    (id) => setItems((l) => l.filter((i) => i.id !== id)),
    [],
  );

  const push = useCallback(
    (arg, kind) => {
      const o = typeof arg === "string" ? { text: arg } : arg;
      const type = o.type || kind || kindOf(`${o.title || ""} ${o.text || ""}`);
      // Justo después de un guardado sin conexión, el "Guardado" de la pantalla se omite:
      // el aviso de "se guardará al tener internet" ya dice lo correcto.
      if (type === "success" && Date.now() - queuedAt.current < 2000) return;
      const id = Math.random();
      setItems((l) => {
        if (l.some((i) => i.title === o.title && i.text === o.text)) return l;
        // Los mensajes fijos (sticky) no se desplazan al llegar otros.
        const fixed = l.filter((i) => i.sticky);
        const rest = l.filter((i) => !i.sticky).slice(-2);
        return [
          ...fixed,
          ...rest,
          {
            id,
            type,
            icon: o.icon,
            title: o.title,
            text: o.text,
            action: o.action,
            sticky: !!o.sticky,
          },
        ];
      });
      if (!o.sticky)
        setTimeout(
          () => dismiss(id),
          o.ms || (type === "error" || type === "warn" ? 5000 : 3200),
        );
    },
    [dismiss],
  );

  // Se perdió la conexión (o la app se abrió sin internet): un aviso temporal, según el rol.
  useEffect(() => {
    if (online) {
      offlineShown.current = false;
      return;
    }
    if (!known || offlineShown.current) return;
    offlineShown.current = true;
    push(isAdmin ? OFFLINE_ADMIN : OFFLINE_CHORIST);
  }, [online, known, isAdmin, push]);

  // Escritura guardada en cola por falta de conexión (solo ocurre con el coordinador).
  useEffect(() => {
    const onQueued = () => {
      queuedAt.current = Date.now();
      hadQueued.current = true;
      push({
        type: "warn",
        icon: "off",
        title: "Sin conexión",
        text: "Tus datos se guardarán cuando tengas conexión a internet.",
        ms: 6500,
      });
    };
    window.addEventListener("laudes:queued", onQueued);
    return () => window.removeEventListener("laudes:queued", onQueued);
  }, [push]);

  // Vuelve internet: el coordinador ve la sincronización; el corista, un aviso breve.
  useEffect(() => {
    if (online && !wasOnline.current) {
      if (hadQueued.current) {
        push({
          type: "info",
          title: "Conexión restablecida",
          text: "Sincronizando tus cambios…",
        });
        waitForPendingWrites(db)
          .then(() => {
            hadQueued.current = false;
            queuedAt.current = 0;
            push({
              type: "success",
              title: "Cambios sincronizados",
              text: "Tus datos ya están guardados en línea.",
            });
          })
          .catch(() => {});
      } else {
        push({ type: "success", title: "Conexión restablecida", ms: 2600 });
      }
    }
    wasOnline.current = online;
  }, [online, push]);

  // Diálogo de confirmación (reemplaza a window.confirm).
  const ask = useCallback(
    (o) =>
      new Promise((resolve) =>
        setDlg({ ...(typeof o === "string" ? { message: o } : o), resolve }),
      ),
    [],
  );
  const close = useCallback(
    (v) => {
      dlg?.resolve(v);
      setDlg(null);
    },
    [dlg],
  );
  useEffect(() => {
    if (!dlg) return;
    const onKey = (e) => e.key === "Escape" && close(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dlg, close]);

  // Con varias opciones (choices) es un aviso (ámbar); si no, eliminar (rojo) o confirmar (neutro).
  const danger = dlg?.danger !== false && !dlg?.choices;
  const dlgKind = dlg?.choices ? "warn" : danger ? "error" : "info";

  return (
    <ToastCtx.Provider value={push}>
      <ConfirmCtx.Provider value={ask}>
        {children}

        <div className="ntf-stack">
          {items.map((i) => (
            <div
              key={i.id}
              className="ntf"
              role={i.type === "error" ? "alert" : "status"}
            >
              <span className={`ntf-ic ${i.type}`}>
                <Ic k={i.icon || i.type} />
              </span>
              <div className="ntf-tx">
                {i.title && <b>{i.title}</b>}
                {i.text && (
                  <span className={i.title ? "sub" : "main"}>{i.text}</span>
                )}
              </div>
              {i.action && (
                <button
                  type="button"
                  className="ntf-act"
                  onClick={() => {
                    i.action.onClick();
                    dismiss(i.id);
                  }}
                >
                  {i.action.label}
                </button>
              )}
              <button
                type="button"
                className="ntf-x"
                aria-label="Cerrar mensaje"
                onClick={() => dismiss(i.id)}
              >
                <Ic k="x" size={14} />
              </button>
            </div>
          ))}
        </div>

        {dlg && (
          <div
            className="dlg-back"
            onMouseDown={(e) => e.target === e.currentTarget && close(false)}
          >
            <div
              className="dlg"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="dlg-t"
              aria-describedby="dlg-m"
            >
              <span className={`ntf-ic ${dlgKind}`}>
                <Ic
                  k={dlg.choices ? "warn" : danger ? "trash" : "info"}
                  size={22}
                />
              </span>
              <h3 id="dlg-t">{dlg.title || "¿Confirmar?"}</h3>
              {dlg.message && <p id="dlg-m">{dlg.message}</p>}
              {!online && !dlg.choices && (
                <p className="dlg-off">
                  Sin conexión: el cambio se aplicará cuando vuelva internet.
                </p>
              )}
              {dlg.choices ? (
                <div className="dlg-act col">
                  {dlg.choices.map((c, n) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`btn${c.primary ? "" : " alt"}${c.danger ? " dg" : ""}`}
                      autoFocus={n === 0}
                      onClick={() => close(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="dlg-act">
                  <button
                    type="button"
                    className="btn alt"
                    autoFocus
                    onClick={() => close(false)}
                  >
                    {dlg.cancelLabel || "Cancelar"}
                  </button>
                  <button
                    type="button"
                    className={`btn${danger ? " danger" : ""}`}
                    onClick={() => close(true)}
                  >
                    {dlg.confirmLabel || "Aceptar"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}
