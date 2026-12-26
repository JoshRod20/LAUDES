import MediaIcon from "./MediaIcon";

/** Botones de audio / video del canto, en la fila del cifrado. */
export default function MediaButtons({ media, openId, onMedia }) {
  return media.map((m) => (
    <button
      key={m.id}
      type="button"
      className="media-btn"
      aria-pressed={openId === m.id}
      aria-label={`${m.role} (${m.media.label})`}
      title={`${m.role} · ${m.media.label}`}
      onClick={() => onMedia(m.id)}
    >
      <MediaIcon kind={m.media.kind} />
    </button>
  ));
}