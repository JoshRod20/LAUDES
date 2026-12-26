import { momentLabel } from "../../config/constants";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useNotation from "../../hooks/useNotation";
import { capoText, keyName } from "../../lib/music";
import useSongView from "../../hooks/useSongView";
import AutoScroll from "./AutoScroll";
import ChordSheet from "./ChordSheet";

const Chevron = ({ d }) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

/**
 * Canto en pantalla completa.
 *  onPrev / onNext  pasan al canto anterior o siguiente de la agenda (null = no hay; sin agenda no se muestran)
 *  total            cantidad de cantos de la agenda (la pastilla ‹ 2 de 5 › solo sale si hay más de uno)
 * Se puede pasar de canto con los botones, con las flechas ← → del teclado o deslizando el dedo.
 */
export default function SongFullscreen({
  song,
  current,
  steps,
  capo,
  moment,
  pos,
  total,
  onPrev,
  onNext,
  onClose,
}) {
  const [notation] = useNotation();
  const view = useSongView("full");
  const box = useRef(null);
  const body = useRef(null);
  const touch = useRef(null);
  const capoLabel = capoText(song, capo);
  const [aviso, setAviso] = useState(true); // aviso de abajo, solo unos segundos

  useEffect(() => {
    const id = setTimeout(() => setAviso(false), 3500);
    return () => clearTimeout(id);
  }, []);

  // El fondo no se desplaza mientras está abierta; el foco pasa a la ventana
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && onPrev) onPrev();
      else if (e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPrev, onNext, onClose]);

  const swipeStart = (e) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const swipeEnd = (e) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x,
      dy = t.clientY - s.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 60) return; // solo deslizamientos claramente horizontales
    if (dx < 0) onNext?.();
    else onPrev?.();
  };

  const title = moment ? `${momentLabel(moment)}: ${song.title}` : song.title;

  return createPortal(
    <div
      className="fsview"
      role="dialog"
      aria-modal="true"
      aria-label={`${song.title}, pantalla completa`}
      tabIndex={-1}
      ref={box}
      onTouchStart={swipeStart}
      onTouchEnd={swipeEnd}
    >
      <header className="fs-top">
        <div className="fs-title">
          <b>{title}</b>
          <span>
            Tono: {keyName(song, current, notation)}
            {capoLabel && ` · ${capoLabel}`}
          </span>
        </div>
        <div className="fs-tools">
          <div className="fs-seg" role="group" aria-label="Tamaño de la letra">
            <button
              type="button"
              onClick={view.smaller}
              disabled={!view.canSmaller}
              aria-label="Letra más pequeña"
            >
              A−
            </button>
            <button
              type="button"
              onClick={view.bigger}
              disabled={!view.canBigger}
              aria-label="Letra más grande"
            >
              A+
            </button>
          </div>
          <button
            type="button"
            className="fs-round cols-btn"
            onClick={view.toggleTwo}
            aria-pressed={view.two}
            aria-label="Ver en dos columnas"
            title="Dos columnas"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect x="4" y="4" width="16" height="16" rx="2.5" />
              <path d="M12 4v16" />
            </svg>
          </button>
          <button
            type="button"
            className="fs-round"
            onClick={onClose}
            aria-label="Salir de pantalla completa"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </header>

      <div className="fs-body" ref={body}>
        <ChordSheet
          lyrics={song.lyrics}
          steps={steps}
          size={view.size}
          twoColumns={view.two}
        />
      </div>

      {aviso && (
        <p className={`fs-aviso${total > 1 ? " with-nav" : ""}`} role="status">
          <span aria-hidden="true">♪</span> Pantalla completa · toca ✕ para salir
        </p>
      )}

      <AutoScroll
        key={`${song.id}-${pos}`}
        getTarget={() => body.current}
        className={total > 1 ? "with-nav" : ""}
      />

      {total > 1 && (
        <footer className="fs-nav" aria-label="Cantos de la agenda">
          <button
            type="button"
            disabled={!onPrev}
            onClick={onPrev || undefined}
            title="Canto anterior"
            aria-label="Canto anterior"
          >
            <Chevron d="M15 5l-7 7 7 7" />
          </button>
          <span>
            {pos + 1} de {total}
          </span>
          <button
            type="button"
            disabled={!onNext}
            onClick={onNext || undefined}
            title="Canto siguiente"
            aria-label="Canto siguiente"
          >
            <Chevron d="M9 5l7 7-7 7" />
          </button>
        </footer>
      )}
    </div>,
    document.body,
  );
}