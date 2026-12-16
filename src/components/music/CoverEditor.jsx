import { useEffect, useRef, useState } from "react";
import { CoverFrame } from "./CoverHero";
import ListCard from "../ui/ListCard";
import { useToast } from "../../context/ToastContext";
import { cardOf, COVER_DEFAULT, fileToCover } from "../../lib/coverImage";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Editor de portada (pantalla completa) con dos pestañas: "Portada" (dentro de la carpeta) y
 * "Tarjeta" (en el cancionero). Cada una se ajusta por separado y la tarjeta puede tener otra imagen.
 * Nada se guarda hasta tocar "Guardar".
 * initial: { cover, pos, x, zoom, ar, cardCover, cardFrame }. `start`: pestaña inicial.
 * onSave recibe los campos listos para guardar en la categoría.
 */
export default function CoverEditor({
  initial,
  name,
  color,
  chips = [],
  saving,
  start = "cover",
  onSave,
  onCancel,
}) {
  const toast = useToast();
  const [cover, setCover] = useState(initial.cover);
  const [main, setMain] = useState({
    pos: initial.pos ?? COVER_DEFAULT.pos,
    x: initial.x ?? COVER_DEFAULT.x,
    zoom: initial.zoom ?? COVER_DEFAULT.zoom,
  });
  const [tab, setTab] = useState(start);
  const [cardCover, setCardCover] = useState(initial.cardCover || "");
  const [cardFrame, setCardFrame] = useState(initial.cardFrame || null);
  const isCard = tab === "card";
  const card = cardOf({
    cover,
    coverPos: main.pos,
    coverX: main.x,
    coverZoom: main.zoom,
    cardCover,
    cardFrame,
  });
  // Ajuste de la pestaña abierta
  const adj = isCard
    ? { pos: card.coverPos, x: card.coverX, zoom: card.coverZoom }
    : main;
  const setAdj = (next) => {
    const value = typeof next === "function" ? next(adj) : next;
    if (isCard) setCardFrame(value);
    else setMain(value);
  };
  const [ar, setAr] = useState(initial.ar ?? null);
  const [reading, setReading] = useState(false);
  const fileRef = useRef(null);
  const drag = useRef(null);
  const set = (k, v) => setAdj((a) => ({ ...a, [k]: v }));

  // Bloquea el scroll de la página de atrás y permite cerrar con Escape
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && !saving && onCancel();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onCancel, saving]);

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir la misma foto
    if (!file) return;
    setReading(true);
    try {
      const data = await fileToCover(file);
      if (isCard) {
        setCardCover(data);
        setCardFrame({ ...COVER_DEFAULT });
      } else {
        setCover(data);
        setMain({ ...COVER_DEFAULT });
        setAr(null);
        // El encuadre de la tarjeta era de la foto anterior
        if (!cardCover) setCardFrame(null);
      }
    } catch (err) {
      toast(err?.message || "No se pudo usar esa imagen");
    } finally {
      setReading(false);
    }
  };

  // Arrastrar sobre la vista previa: la foto sigue al dedo
  const onDown = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = {
      px: e.clientX,
      py: e.clientY,
      x: adj.x,
      pos: adj.pos,
      w: r.width,
      h: r.height,
    };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    setAdj((a) => ({
      ...a,
      x: Math.round(clamp(d.x - ((e.clientX - d.px) / d.w) * 100, 0, 100)),
      pos: Math.round(clamp(d.pos - ((e.clientY - d.py) / d.h) * 100, 0, 100)),
    }));
  };
  const onUp = () => {
    drag.current = null;
  };

  const save = () =>
    onSave({
      cover,
      coverPos: main.pos,
      coverX: main.x,
      coverZoom: Number(main.zoom.toFixed(2)),
      ...(ar ? { coverAr: Number(ar.toFixed(3)) } : null),
      cardCover,
      cardFrame,
    });

  const busy = reading || saving;
  const title = name?.trim() || "Nombre de la categoría";

  return (
    <div className="ced" role="dialog" aria-modal="true" aria-label="Portada">
      <div className="ced-top">
        <button
          type="button"
          className="ced-x"
          onClick={onCancel}
          disabled={saving}
        >
          Cancelar
        </button>
        <b>Portada</b>
        <button type="button" className="ced-ok" onClick={save} disabled={busy}>
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </div>

      <div className="ced-body">
        <div className="ced-tabs" role="group" aria-label="Qué imagen editar">
          {[
            // [pestaña, nombre, dónde se ve, dibujo del icono]
            ["cover", "Portada", "En la carpeta", "M7 3h10v18H7zM7 16l3-3 7 6"],
            [
              "card",
              "Tarjeta",
              "En el cancionero",
              "M3 7h18v10H3zM6 11h5M6 14h3",
            ],
          ].map(([id, label, where, icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              <i aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icon} />
                </svg>
              </i>
              <span>
                <b>{label}</b>
                <small>{where}</small>
              </span>
            </button>
          ))}
        </div>

        {isCard ? (
          <div
            className="ced-card ced-drag"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <ListCard dot={color} title={title} badge={chips[0]} {...card} />
          </div>
        ) : (
          <div
            className="ced-frame"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <CoverFrame
              cover={cover}
              pos={main.pos}
              x={main.x}
              zoom={main.zoom}
              ar={ar}
              color={color}
              title={title}
              chips={chips}
              busy={reading}
              onRatio={setAr}
            />
          </div>
        )}
        <p className="ced-hint">
          {isCard
            ? "Así se ve en el cancionero. Arrastra la foto para moverla."
            : "Así se ve dentro de la carpeta. Arrastra la foto para moverla."}
        </p>

        <div className="ced-ctl">
          <label className="ced-row">
            <span>
              Acercar <em>{adj.zoom.toFixed(2)}×</em>
            </span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={adj.zoom}
              onChange={(e) => set("zoom", Number(e.target.value))}
            />
          </label>
          <label className="ced-row">
            <span>
              Mover a los lados <em>{adj.x}%</em>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={adj.x}
              onChange={(e) => set("x", Number(e.target.value))}
            />
          </label>
          <label className="ced-row">
            <span>
              Subir o bajar <em>{adj.pos}%</em>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={adj.pos}
              onChange={(e) => set("pos", Number(e.target.value))}
            />
          </label>
        </div>

        <div className="ced-act">
          <label className="ced-pick" aria-disabled={busy}>
            {reading
              ? "Preparando imagen…"
              : isCard
                ? "Otra imagen para la tarjeta"
                : "Cambiar imagen"}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={pickFile}
              disabled={busy}
              hidden
            />
          </label>
          <button
            type="button"
            className="ced-reset"
            onClick={() =>
              isCard ? setCardFrame(null) : setMain({ ...COVER_DEFAULT })
            }
            disabled={busy}
          >
            Restablecer
          </button>
          {isCard && cardCover && (
            <button
              type="button"
              className="ced-reset"
              onClick={() => {
                setCardCover("");
                setCardFrame(null);
              }}
              disabled={busy}
            >
              Usar la de la portada
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
