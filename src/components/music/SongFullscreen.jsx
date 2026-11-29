import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useNotation from "../../hooks/useNotation";
import { capoText, keyName } from "../../lib/music";
import ChordSheet from "./ChordSheet";

const SIZES = [0.85, 1, 1.25, 1.55, 1.9, 2.3]; // tamaños de la letra (1 = normal)
const KEY = "laudes_fs_size";
const OLD_KEY = "laudatio_fs_size"; // nombre anterior; se lee una vez para no perder el tamaño guardado
const readSize = () => {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n < SIZES.length ? n : 1;
  } catch {
    return 1;
  }
};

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
  const [size, setSize] = useState(readSize);
  const box = useRef(null);
  const touch = useRef(null);
  const capoLabel = capoText(song, capo);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(size));
    } catch {
      /* se aplica solo en esta sesión */
    }
  }, [size]);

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

  const title = moment ? `${moment}: ${song.title}` : song.title;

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
          <button
            type="button"
            onClick={() => setSize((s) => s - 1)}
            disabled={size === 0}
            aria-label="Letra más pequeña"
          >
            A−
          </button>
          <button
            type="button"
            onClick={() => setSize((s) => s + 1)}
            disabled={size === SIZES.length - 1}
            aria-label="Letra más grande"
          >
            A+
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir de pantalla completa"
          >
            ✕
          </button>
        </div>
      </header>

      <div className="fs-body" style={{ "--fs": SIZES[size] }}>
        <ChordSheet lyrics={song.lyrics} steps={steps} />
      </div>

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
