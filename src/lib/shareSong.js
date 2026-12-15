import { capoText, isChord, keyName, parseLine, transposeChord } from "./music";
import { BULLETS, splitLine } from "./lyricFormat";
import { themeColors } from "./shareAgenda";

const clean = (t) => String(t || "").replace(/\*\*|__/g, "");

/**
 * Letra del canto como pares de líneas alineadas: [{ chords, lyric }].
 * `chords` va vacío si la línea no tiene acordes (o si se pidió solo la letra).
 * Los textos entre corchetes que no son acordes ([Coro], [x2]…) se conservan tal cual.
 */
export function songRows(song, { key, notation, chords = true }) {
  const steps = key ? key.steps : 0;
  const rows = [];
  for (const raw of String(song.lyrics || "").split("\n")) {
    const { body, attrs } = splitLine(raw);
    if (!body.trim()) {
      rows.push({ chords: "", lyric: "", gap: true });
      continue;
    }
    let chordLine = "",
      lyric = attrs.bullet ? BULLETS[attrs.bullet] + " " : ""; // la viñeta va al inicio de la línea
    for (const seg of parseLine(body)) {
      const text = clean(seg.text);
      if (chords && seg.chord) {
        const c = isChord(seg.chord)
          ? transposeChord(seg.chord, steps, notation)
          : `[${seg.chord}]`;
        // El acorde queda sobre su sílaba; si el anterior es más largo, se deja un espacio.
        chordLine = chordLine.padEnd(lyric.length, " ");
        if (chordLine.length && !chordLine.endsWith(" ")) chordLine += " ";
        lyric = lyric.padEnd(chordLine.length, " ");
        chordLine += c;
        lyric += text;
      } else if (!chords && seg.chord && !isChord(seg.chord)) {
        lyric += `[${seg.chord}]` + text;
      } else lyric += text;
    }
    rows.push({ chords: chordLine.trimEnd(), lyric: lyric.trimEnd() });
  }
  return rows;
}

/** Encabezado del canto: título, autor, tono y capotrasto. */
function headerOf(song, current, notation, capo) {
  const info = [`Tono: ${keyName(song, current, notation)}`];
  const c = capoText(song, capo);
  if (c) info.push(c);
  return {
    title: song.title,
    author: String(song.author || "").trim(),
    info: info.join(" · "),
  };
}

/** Texto plano del canto, con los acordes sobre la letra. */
export function songText(
  song,
  { current, steps, notation, capo, chords = true },
) {
  const h = headerOf(song, current, notation, capo);
  const out = [h.title];
  if (h.author) out.push(h.author);
  out.push(h.info, "");
  for (const r of songRows(song, { key: { steps }, notation, chords })) {
    if (r.gap) {
      out.push("");
      continue;
    }
    if (r.chords) out.push(r.chords);
    if (r.lyric) out.push(r.lyric);
  }
  return out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Parte un par (acordes, letra) en tramos que quepan en `cols` columnas, sin cortar un acorde ni una palabra. */
function wrapRow(r, cols) {
  const len = Math.max(r.chords.length, r.lyric.length);
  if (len <= cols) return [r];
  const out = [];
  let c = r.chords,
    l = r.lyric;
  while (Math.max(c.length, l.length) > cols) {
    let cut = -1;
    for (let i = Math.min(cols, l.length); i > 0; i--) {
      const free = !(c[i - 1] && c[i - 1] !== " " && c[i] && c[i] !== " ");
      if (l[i] === " " && free) {
        cut = i;
        break;
      }
    }
    if (cut <= 0) cut = cols;
    out.push({
      chords: c.slice(0, cut).trimEnd(),
      lyric: l.slice(0, cut).trimEnd(),
    });
    c = c.slice(cut);
    l = l.slice(cut);
    // Se quita el espacio sobrante del inicio, igual en las dos líneas para no desalinear.
    const lead = Math.min(
      c.trim() ? c.length - c.trimStart().length : Infinity,
      l.trim() ? l.length - l.trimStart().length : Infinity,
    );
    if (Number.isFinite(lead)) {
      c = c.slice(lead);
      l = l.slice(lead);
    }
  }
  out.push({ chords: c.trimEnd(), lyric: l.trimEnd() });
  return out;
}

/** Imagen PNG del canto con los colores del tema activo. Devuelve un Blob. */
export async function songImage(
  song,
  { current, steps, notation, capo, chords = true },
) {
  try {
    await document.fonts?.ready;
  } catch {
    /* sin API de fuentes */
  }
  const W = 1080,
    PAD = 56,
    F = 30,
    LH = 42,
    CH = 34;
  const { bg, fg, muted, accent } = themeColors();
  const sans = getComputedStyle(document.body).fontFamily || "sans-serif";
  const mono =
    "ui-monospace, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = `500 ${F}px ${mono}`;
  const cw = probe.measureText("M").width;
  const cols = Math.floor((W - PAD * 2) / cw);

  const h = headerOf(song, current, notation, capo);
  const ops = [];
  let y = PAD + 44;
  const add = (t, x, yy, f, color) => ops.push({ t, x, y: yy, f, color });

  probe.font = `700 46px ${sans}`;
  // Título en varias líneas si no cabe
  const words = h.title.split(" ");
  let cur = "";
  for (const w of words) {
    const n = cur ? `${cur} ${w}` : w;
    if (cur && probe.measureText(n).width > W - PAD * 2) {
      add(cur, PAD, y, `700 46px ${sans}`, fg);
      y += 58;
      cur = w;
    } else cur = n;
  }
  add(cur, PAD, y, `700 46px ${sans}`, fg);
  y += 46;
  if (h.author) {
    add(h.author, PAD, y, `400 30px ${sans}`, muted);
    y += 42;
  }
  add(h.info, PAD, y, `600 28px ${sans}`, accent);
  y += 30;
  ops.push({ rule: true, y, color: muted });
  y += 44;

  for (const r of songRows(song, { key: { steps }, notation, chords })) {
    if (r.gap) {
      y += LH * 0.6;
      continue;
    }
    for (const p of wrapRow(r, cols)) {
      if (p.chords) {
        add(p.chords, PAD, y, `700 ${F}px ${mono}`, accent);
        y += CH;
      }
      if (p.lyric) {
        add(p.lyric, PAD, y, `500 ${F}px ${mono}`, fg);
        y += LH;
      }
    }
  }
  const H = y + 20 + PAD;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";
  for (const o of ops) {
    if (o.rule) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = o.color;
      ctx.fillRect(PAD, o.y, W - PAD * 2, 2);
      ctx.globalAlpha = 1;
      continue;
    }
    ctx.font = o.f;
    ctx.fillStyle = o.color;
    ctx.fillText(o.t, o.x, o.y);
  }
  ctx.font = `500 22px ${sans}`;
  ctx.fillStyle = muted;
  ctx.textAlign = "right";
  ctx.fillText("LAUDES", W - PAD, H - PAD / 2);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
