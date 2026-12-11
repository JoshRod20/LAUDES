import { useEffect, useState } from "react";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { agendaImage, agendaText } from "../../lib/shareAgenda";
import { copyText, shareImage, shareLink } from "../../lib/share";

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

const MSG = {
  shared: "",
  cancelled: "",
  failed: "No se pudo compartir",
};

/** Hoja para compartir la agenda: enlace, texto o imagen en formato de bloc de notas. */
export default function ShareSheet({ agenda: a, onClose }) {
  const { getSong } = useData();
  const toast = useToast();
  const [busy, setBusy] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const url = `${window.location.origin}/agenda/${a.id}`;

  const run = async (name, fn, okCopied) => {
    setBusy(name);
    let r = "failed";
    try {
      r = await fn();
    } catch {
      r = "failed";
    }
    setBusy("");
    if (r === "copied") toast(okCopied || "Copiado");
    else if (r === "downloaded") toast("Imagen guardada en tu dispositivo");
    else if (r === "failed") toast(MSG.failed);
    if (r !== "failed" && r !== "cancelled") onClose();
  };

  const opts = [
    {
      id: "link",
      icon: "link",
      title: "Enlace de la agenda",
      desc: "Quien lo abra verá la agenda en la app.",
      go: () =>
        run(
          "link",
          () => shareLink({ title: a.title, text: a.title, url }),
          "Enlace copiado",
        ),
    },
    {
      id: "image",
      icon: "image",
      title: "Imagen",
      desc: "Captura con el formato de bloc de notas.",
      go: () =>
        run("image", async () =>
          shareImage(
            await agendaImage(a, getSong),
            `agenda-${a.id}.png`,
            a.title,
          ),
        ),
    },
    {
      id: "copy",
      icon: "copy",
      title: "Copiar texto",
      desc: "Momentos y cantos en formato de bloc de notas, listo para pegar.",
      go: () =>
        run(
          "copy",
          async () =>
            (await copyText(agendaText(a, getSong))) ? "copied" : "failed",
          "Texto copiado",
        ),
    },
  ];

  return (
    <div
      className="sheet-back"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Compartir agenda"
      >
        <div className="sheet-grab" aria-hidden="true" />
        <h3>Compartir agenda</h3>
        {opts.map((o) => (
          <button
            key={o.id}
            type="button"
            className="sheet-opt"
            disabled={!!busy}
            onClick={o.go}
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
