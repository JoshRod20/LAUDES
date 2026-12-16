import { useEffect, useRef, useState } from "react";
import { useToast } from "../../context/ToastContext";

const SPEEDS = [8, 14, 22, 32, 45, 62, 85]; // píxeles por segundo
const KEY = "laudes_scroll_speed";
const MENU_KEY = "laudes_scroll_menu"; // "0" = controles de velocidad plegados

const readMenu = () => {
  try {
    return localStorage.getItem(MENU_KEY) !== "0";
  } catch {
    return true;
  }
};

const readSpeed = () => {
  try {
    const raw = localStorage.getItem(KEY);
    const n = Number(raw);
    return raw !== null && Number.isInteger(n) && n >= 0 && n < SPEEDS.length
      ? n
      : 2;
  } catch {
    return 2;
  }
};

/**
 * Botón flotante que baja el canto solo, con velocidad regulable.
 *  getTarget  devuelve el elemento que se desplaza
 * Mientras se toca la pantalla se detiene un momento; al soltar, sigue desde donde quedó.
 */
export default function AutoScroll({ getTarget, className = "", style }) {
  const toast = useToast();
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(readSpeed);
  const [menu, setMenu] = useState(readMenu);
  const [ended, setEnded] = useState(false); // se detuvo al final del canto
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(speed));
    } catch {
      /* se aplica solo en esta sesión */
    }
  }, [speed]);

  useEffect(() => {
    try {
      localStorage.setItem(MENU_KEY, menu ? "1" : "0");
    } catch {
      /* se aplica solo en esta sesión */
    }
  }, [menu]);

  useEffect(() => {
    if (!playing) return;
    let frame,
      last,
      pending = 0,
      held = false,
      lock,
      done = false;

    const hold = (e) => {
      // Tocar los propios controles no detiene el desplazamiento
      if (!e.target.closest?.(".autoscroll")) held = true;
    };
    const release = () => {
      held = false;
    };

    const tick = (now) => {
      // Si la app estuvo en segundo plano, no se da un salto al volver
      const dt = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      const el = getTarget();
      if (el && !held) {
        pending += SPEEDS[speedRef.current] * dt;
        const px = Math.floor(pending);
        if (px >= 1) {
          pending -= px;
          const before = el.scrollTop;
          el.scrollBy({ top: px, behavior: "instant" });
          if (el.scrollTop === before) {
            setEnded(true);
            setPlaying(false); // llegó al final
            return;
          }
        }
      }
      frame = requestAnimationFrame(tick);
    };

    // La pantalla del celular no se apaga mientras baja (donde el navegador lo permite)
    const keepAwake = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock?.request("screen");
        if (done) l?.release();
        else lock = l;
      } catch {
        /* sin permiso: el desplazamiento funciona igual */
      }
    };

    window.addEventListener("touchstart", hold, { passive: true });
    window.addEventListener("touchend", release);
    window.addEventListener("touchcancel", release);
    document.addEventListener("visibilitychange", keepAwake);
    keepAwake();
    frame = requestAnimationFrame(tick);

    return () => {
      done = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("touchstart", hold);
      window.removeEventListener("touchend", release);
      window.removeEventListener("touchcancel", release);
      document.removeEventListener("visibilitychange", keepAwake);
      lock?.release().catch(() => {});
    };
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    if (!playing) {
      const el = getTarget();
      if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setEnded(true);
        toast("No hay más canto para bajar");
        return;
      }
    }
    setEnded(false);
    setPlaying((p) => !p);
  };

  /** Detiene el desplazamiento y vuelve al inicio del canto. */
  const toTop = () => {
    setPlaying(false);
    setEnded(false);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    getTarget()?.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
  };

  return (
    <div
      className={`autoscroll ${className}`}
      style={style}
      role="group"
      aria-label="Desplazamiento automático"
    >
      {/* Arriba del menú; también queda a mano cuando el canto llega al final */}
      {((playing && menu) || (!playing && ended)) && (
        <button
          type="button"
          className="to-top"
          onClick={toTop}
          aria-label="Subir al inicio del canto"
          title="Subir al inicio"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 4h14M12 20V9M6.5 14.5L12 9l5.5 5.5" />
          </svg>
        </button>
      )}
      {playing && (
        <button
          type="button"
          className={`fold${menu ? "" : " closed"}`}
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-label={
            menu ? "Ocultar controles de velocidad" : "Mostrar controles de velocidad"
          }
          title={menu ? "Ocultar velocidad" : "Mostrar velocidad"}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}
      {playing && menu && (
        <>
          <button
            type="button"
            onClick={() => setSpeed((s) => s - 1)}
            disabled={speed === 0}
            aria-label="Más lento"
          >
            −
          </button>
          <span aria-label={`Velocidad ${speed + 1} de ${SPEEDS.length}`}>
            {speed + 1}
          </span>
          <button
            type="button"
            onClick={() => setSpeed((s) => s + 1)}
            disabled={speed === SPEEDS.length - 1}
            aria-label="Más rápido"
          >
            +
          </button>
        </>
      )}
      <button
        type="button"
        className="play"
        onClick={toggle}
        aria-label={playing ? "Pausar" : "Bajar el canto automáticamente"}
        title={playing ? "Pausar" : "Bajar automáticamente"}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          {playing ? (
            <path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z" />
          ) : (
            <path
              d="M6 6l6 6 6-6M6 13l6 6 6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </button>
    </div>
  );
}