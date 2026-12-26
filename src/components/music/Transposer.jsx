import useNotation from "../../hooks/useNotation";
import { keyName, semitones, shiftKey } from "../../lib/music";
import "../../styles/song-tools.css";

const Icon = ({ d }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

/**
 * Tarjeta de herramientas del canto.
 *  Fila 1: tono (− tono +), restablecer y pantalla completa (si se pasa onFullscreen).
 *  Fila 2: lo que llegue como children (audio, video, cifrado, tamaño y columnas).
 */
export default function Transposer({
  song,
  current,
  onChange,
  onFullscreen,
  children,
}) {
  const [notation] = useNotation();
  const d = semitones(song.key, current);
  return (
    <div className="tools tcard">
      <div className="tstep">
        <button
          type="button"
          onClick={() => onChange(shiftKey(current, -1))}
          aria-label="Bajar un semitono"
        >
          −
        </button>
        <div className="k">
          {keyName(song, current, notation)}
          <small>
            {d ? `${d > 0 ? "+" : ""}${d} semitonos` : "Tono original"}
          </small>
        </div>
        <button
          type="button"
          onClick={() => onChange(shiftKey(current, 1))}
          aria-label="Subir un semitono"
        >
          +
        </button>
      </div>
      <button
        type="button"
        className="tbtn"
        onClick={() => onChange(song.key)}
        aria-label="Restablecer tono"
      >
        <Icon d="M4 9a8 8 0 1 1 0 6M4 4v5h5" />
      </button>
      {onFullscreen && (
        <button
          type="button"
          className="tbtn"
          onClick={onFullscreen}
          aria-label="Ver el canto en pantalla completa"
          title="Pantalla completa"
        >
          <Icon d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
        </button>
      )}
      {children && <div className="trow">{children}</div>}
    </div>
  );
}
