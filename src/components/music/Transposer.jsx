import useNotation from "../../hooks/useNotation";
import { keyName, semitones, shiftKey } from "../../lib/music";
import MediaIcon from "./MediaIcon";

/**
 * Barra del tono: − tono + ↺ y, a la derecha, los botones de audio / video del canto.
 *  media    [{ id, role, media }]  (media = resultado de mediaOf); el icono depende del tipo de enlace
 *  openId   id del que está abierto en el reproductor
 *  onMedia  recibe el id al tocar un botón (abre o cierra el reproductor)
 */
export default function Transposer({
  song,
  current,
  onChange,
  media = [],
  openId,
  onMedia,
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
      {media.length > 0 && (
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
        </div>
      )}
    </div>
  );
}
