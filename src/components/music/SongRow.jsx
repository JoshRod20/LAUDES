import { Link } from "react-router-dom";
import { capoText, keyName } from "../../lib/music";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

/**
 * Tarjeta de canto. Opcionales:
 *  agendaId + ix  el canto pertenece a esa agenda: al abrirlo se puede pasar al anterior / siguiente
 *  capo           traste del capotrasto en la agenda (si no se pasa, el del canto del cancionero)
 *  note           texto extra antes del capo (p. ej. el nombre de la carpeta)
 *  onRemove       (coordinador) muestra ✕ para quitar el canto
 *  editTo         (coordinador) muestra un lápiz que lleva a esa ruta para cambiar el canto
 * Debajo del título se muestra "nota · capo · autor" (solo lo que exista).
 */
export default function SongRow({
  song,
  tone,
  capo,
  note,
  onRemove,
  editTo,
  agendaId,
  ix,
}) {
  const k = tone || song.key;
  const capoLabel = capoText(song, capo);
  const author = typeof song.author === "string" ? song.author.trim() : "";
  const meta = [note, capoLabel].filter(Boolean).join(" · ");
  const from =
    agendaId != null && ix != null
      ? `&a=${encodeURIComponent(agendaId)}&i=${ix}`
      : "";
  return (
    <div className="song songcard">
      <Link
        className="lk"
        to={`/canto/${song.id}?k=${encodeURIComponent(k)}${from}`}
      >
        <svg
          className="song-ic"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          aria-hidden="true"
          {...P}
        >
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </svg>
        <span className="grow">
          <b>{song.title}</b>
          {(meta || author) && (
            <span className="mu block song-sub">
              {meta && <span className="song-sub-main">{meta}</span>}
              {meta && author && (
                <span className="song-sub-sep" aria-hidden="true">
                  ·
                </span>
              )}
              {author && (
                <span className="song-author" title={`Autor: ${author}`}>
                  {author}
                </span>
              )}
            </span>
          )}
        </span>
        <span className="skey">{keyName(song, k)}</span>
        <svg
          className="song-go"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          aria-hidden="true"
          {...P}
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </Link>
      {editTo && (
        <Link className="x" to={editTo} aria-label="Cambiar canto">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
            {...P}
          >
            <path d="M4 20h4L19 9l-4-4L4 16z" />
            <path d="M13.5 6.5l4 4" />
          </svg>
        </Link>
      )}
      {onRemove && (
        <button className="x" onClick={onRemove} aria-label="Quitar">
          ✕
        </button>
      )}
    </div>
  );
}
