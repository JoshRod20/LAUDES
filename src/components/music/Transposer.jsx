import useNotation from "../../hooks/useNotation";
import { keyName, semitones, shiftKey } from "../../lib/music";
import MediaIcon from "./MediaIcon";

/**
 * Barra del tono: − tono + ↺ y, a la derecha, los botones de audio / video del canto y el de pantalla completa.
 *  media    [{ id, role, media }]  (media = resultado de mediaOf); el icono depende del tipo de enlace
 *  openId   id del que está abierto en el reproductor
 *  onMedia  recibe el id al tocar un botón (abre o cierra el reproductor)
 *  onFullscreen  si se pasa, muestra el icono de pantalla completa al final de los botones de la derecha
 */
export default function Transposer({
  song,
  current,
  onChange,
  media = [],
  openId,
  onMedia,
  onFullscreen,
}) {
  const [notation] = useNotation();
  const d = semitones(song.key, current);
  return (
    <div className="tools">
      <button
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
        onClick={() => onChange(shiftKey(current, 1))}
        aria-label="Subir un semitono"
      >
        +
      </button>
      <button
        onClick={() => onChange(song.key)}
        aria-label="Restablecer"
        style={{ fontSize: "1rem" }}
      >
        ↺
      </button>
      {(media.length > 0 || onFullscreen) && (
        <div className="tools-media">
          {media.map((m) => (
            <button
              key={m.id}
              type="button"
              className="mbtn"
              aria-pressed={openId === m.id}
              aria-label={`${m.role} (${m.media.label})`}
              title={`${m.role} · ${m.media.label}`}
              onClick={() => onMedia(m.id)}
            >
              <MediaIcon kind={m.media.kind} />
            </button>
          ))}
          {onFullscreen && (
            <button
              type="button"
              className="mbtn"
              aria-label="Ver el canto en pantalla completa"
              title="Pantalla completa"
              onClick={onFullscreen}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
