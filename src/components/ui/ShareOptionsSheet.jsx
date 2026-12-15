import { useEffect, useState } from "react";
import { useToast } from "../../context/ToastContext";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
const ICON = {
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1" />
    </>
  ),
};
const Ic = ({ k }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...P}>
    {ICON[k]}
  </svg>
);

/**
 * Hoja inferior con las formas de compartir: enlace, imagen, descarga y texto.
 * options: [{ id, icon: "link"|"image"|"download"|"copy", title, desc, run: () => Promise<resultado>, copied? }]
 * (cada `run` devuelve "shared" | "copied" | "downloaded" | "cancelled" | "failed").
 * `children` se muestra entre el título y las opciones (p. ej. un interruptor).
 */
export default function ShareOptionsSheet({
  title,
  label,
  options,
  onClose,
  children,
}) {
  const toast = useToast();
  const [busy, setBusy] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const go = async (o) => {
    setBusy(o.id);
    let r = "failed";
    try {
      r = await o.run();
    } catch {
      r = "failed";
    }
    setBusy("");
    if (r === "copied") toast(o.copied || "Copiado");
    else if (r === "downloaded") toast("Imagen guardada en tu dispositivo");
    else if (r === "failed") toast("No se pudo compartir");
    if (r !== "failed" && r !== "cancelled") onClose();
  };

  return (
    <div
      className="sheet-back"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label || title}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <h3>{title}</h3>
        {children}
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className="sheet-opt"
            disabled={!!busy}
            onClick={() => go(o)}
          >
            <span className="ntf-ic info">
              <Ic k={o.icon} />
            </span>
            <span>
              <b>{busy === o.id ? "Preparando…" : o.title}</b>
              <span className="d">{o.desc}</span>
            </span>
          </button>
        ))}
        <button type="button" className="btn alt sheet-x" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
