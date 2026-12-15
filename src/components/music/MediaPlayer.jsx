import { useEffect, useState } from "react";
import { resolveTikTok } from "../../lib/media";
import MediaIcon from "./MediaIcon";

/**
 * Reproductor dentro de la app para el audio o enlace de un canto.
 *  media    resultado de mediaOf()
 *  title    texto de arriba ("Audio de ensayo", "Video")
 *  onClose  cierra el reproductor (y detiene la reproducción)
 */
export default function MediaPlayer({ media, title, onClose }) {
  const [failed, setFailed] = useState(false);
  const { kind, url, label } = media;

  // Enlaces cortos de TikTok (vm.tiktok.com, tiktok.com/t/…): se averigua el video antes de incrustarlo
  const [found, setFound] = useState({ url: "", src: null, done: false });
  const short = kind === "tiktok" && !media.src && !!media.resolvable;
  useEffect(() => {
    if (!short) return undefined;
    let off = false;
    resolveTikTok(url).then((src) => {
      if (!off) setFound({ url, src, done: true });
    });
    return () => {
      off = true;
    };
  }, [short, url]);

  const mine = found.url === url;
  const src = media.src || (short && mine ? found.src : null);
  const resolving = short && !(mine && found.done);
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

      {!src && resolving && (
        <p className="mu hint mp-msg">Cargando video de TikTok…</p>
      )}

      {!canEmbed && !resolving && (
        <p className="mu hint mp-msg">
          {failed
            ? "No se pudo reproducir el audio aquí. Toca “Abrir fuera” para escucharlo."
            : media.photo
              ? "Esta publicación de TikTok (fotos con audio) no se puede ver dentro de la app. Toca “Abrir fuera” para verla en TikTok."
              : short
                ? "Este video de TikTok no se pudo abrir dentro de la app. Toca “Abrir fuera” para verlo en TikTok."
                : "Este enlace no se puede reproducir dentro de la app. Toca “Abrir fuera” para abrirlo."}
        </p>
      )}
    </section>
  );
}
