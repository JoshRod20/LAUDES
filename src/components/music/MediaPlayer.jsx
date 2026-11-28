import { useState } from "react";
import MediaIcon from "./MediaIcon";

/**
 * Reproductor dentro de la app para el audio o enlace de un canto.
 *  media    resultado de mediaOf()
 *  title    texto de arriba ("Audio de ensayo", "Video")
 *  onClose  cierra el reproductor (y detiene la reproducción)
 */
export default function MediaPlayer({ media, title, onClose }) {
  const [failed, setFailed] = useState(false);
  const { kind, src, url, label } = media;
  const canEmbed = !!src && !failed;

  return (
    <section className="mplayer" aria-label={`Reproductor: ${title}`}>
      <header className="mp-head">
        <MediaIcon kind={kind} size={18} />
        <span className="mp-title">
          {title} · {label}
        </span>
        <a
          className="mp-open"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir fuera
        </a>
        <button
          type="button"
          className="mp-x"
          onClick={onClose}
          aria-label="Cerrar reproductor"
        >
          ✕
        </button>
      </header>

      {canEmbed && kind === "audio" && (
        <audio
          className="mp-audio"
          controls
          autoPlay
          preload="metadata"
          src={src}
          onError={() => setFailed(true)}
        />
      )}

      {canEmbed && kind === "tiktok" && (
        <iframe
          className="mp-frame tall"
          src={src}
          title={`${title} en TikTok`}
          allow="autoplay; encrypted-media; fullscreen"
          allowFullScreen
        />
      )}

      {canEmbed && (kind === "youtube" || kind === "drive") && (
        <iframe
          className="mp-frame"
          src={src}
          title={`${title} en ${label}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )}

      {!canEmbed && (
        <p className="mu hint mp-msg">
          {failed
            ? "No se pudo reproducir el audio aquí."
            : "Este enlace no se puede reproducir dentro de la app."}{" "}
          Usa “Abrir fuera” para escucharlo.
        </p>
      )}
    </section>
  );
}