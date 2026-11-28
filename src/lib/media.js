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
    const m = u.pathname.match(/\/video\/(\d+)/);
    return {
      kind: "tiktok",
      label: "TikTok",
      // Los enlaces cortos (vm.tiktok.com, /t/…) no traen el número del video y no se pueden incrustar.
      src: m ? `https://www.tiktok.com/embed/v2/${m[1]}` : null,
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
