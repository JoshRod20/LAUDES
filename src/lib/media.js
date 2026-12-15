/**
 * Detecta qué es un enlace de audio / video para reproducirlo dentro de la app.
 * Devuelve null si no es un enlace válido; si no, { kind, label, src, url }:
 *  kind   "youtube" | "tiktok" | "drive" | "audio" | "link"  (decide el icono del botón)
 *  src    dirección que se puede incrustar en la app (null = solo se puede abrir fuera)
 *  url    el enlace original
 */
const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba)$/i;
const YT_ID = /^[\w-]{11}$/;

function youtube(u) {
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/);
    id = u.searchParams.get("v") || (m && m[1]);
  } else return null;

  const start = (
    u.searchParams.get("t") ||
    u.searchParams.get("start") ||
    ""
  ).replace(/s$/, "");
  const q = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1" });
  if (/^\d+$/.test(start)) q.set("start", start);

  if (id && YT_ID.test(id))
    return `https://www.youtube-nocookie.com/embed/${id}?${q}`;
  const list = u.searchParams.get("list");
  if (list) {
    q.set("list", list);
    return `https://www.youtube-nocookie.com/embed/videoseries?${q}`;
  }
  return "";
}

/* ───────────────────────── TikTok ───────────────────────── */

const tiktokEmbed = (id) => `https://www.tiktok.com/embed/v2/${id}`;

/** Número del video en enlaces largos: /@usuario/video/123…, /@usuario/photo/123…, m.tiktok.com/v/123.html, /embed/v2/123… */
function tiktokId(u) {
  const m = u.pathname.match(/\/(?:video|v|embed(?:\/v2)?)\/(\d{6,})/);
  return m
    ? m[1]
    : u.searchParams.get("item_id") ||
        u.searchParams.get("share_item_id") ||
        null;
}

const tiktokCache = new Map();

/**
 * Para enlaces cortos: pregunta a TikTok (oEmbed) cuál es el video y devuelve la
 * dirección para incrustarlo, o null si no se pudo (sin internet, enlace caído…).
 */
export async function resolveTikTok(url) {
  if (tiktokCache.has(url)) return tiktokCache.get(url);
  let src = null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
      { signal: ctl.signal },
    );
    if (r.ok) {
      const j = await r.json();
      const html = String(j.html || "");
      if (/\/photo\//.test(html)) return null; // publicación de fotos: no se puede incrustar

      const m =
        html.match(/data-video-id="(\d+)"/) ||
        html.match(/\/(?:video|photo)\/(\d+)/);
      if (m) src = tiktokEmbed(m[1]);
    }
  } catch {
    /* sin respuesta: se queda el botón "Abrir fuera" */
  } finally {
    clearTimeout(timer);
  }
  if (src)   tiktokCache.set(url, src);
  return src;
}

export function mediaOf(url) {
  const text = String(url || "").trim();
  if (!text) return null;
  let u;
  try {
    u = new URL(text);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^www\./, "");

  const yt = youtube(u);
  if (yt !== null)
    return { kind: "youtube", label: "YouTube", src: yt || null, url: text };

  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const id = tiktokId(u);
    const photo = /\/photo\/\d+/.test(u.pathname); // fotos con audio: TikTok no permite incrustarlas
    return {
      kind: "tiktok",
      label: "TikTok",
      src: id ? tiktokEmbed(id) : null,
      photo,
      // Enlaces cortos (vm.tiktok.com, vt.tiktok.com, tiktok.com/t/…): no traen el número
      // del video; el reproductor lo averigua con resolveTikTok().
      resolvable: !id && !photo,
      url: text,
    };
  }

  if (host === "drive.google.com") {
    const m = u.pathname.match(/\/file\/d\/([^/]+)/);
    const id = m ? m[1] : u.searchParams.get("id");
    return {
      kind: "drive",
      label: "Google Drive",
      src: id ? `https://drive.google.com/file/d/${id}/preview` : null,
      url: text,
    };
  }

  if (AUDIO_EXT.test(u.pathname))
    return { kind: "audio", label: "Audio", src: text, url: text };

  return { kind: "link", label: "Enlace", src: null, url: text };
}
