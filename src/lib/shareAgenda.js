import { momentLabel } from "../config/constants";
import { PART_LABEL } from "../config/constants";
import { agendaWhen } from "./dates";
import {
  momentOf,
  momentsOf,
  momentsOfPart,
  partsOf,
  playlistOf,
} from "./agenda";
import { capoOf, keyName } from "./music";

/** "Título _ Autor - CP1/C" (el tono va en cifrado inglés, como en el bloc de notas). */
const line = (i) => {
  const s = i.song;
  const author = String(s.author || "").trim();
  const capo = capoOf(s, i.capo);
  const key = keyName(s, i.key || s.key, "en");
  return `${s.title}${author ? ` _ ${author}` : ""} - ${capo ? `CP${capo}/` : ""}${key}`;
};

/** Agenda como bloques en el orden en que se canta: [{kind:"part",label}] y [{kind:"moment",label,songs:[texto]}]. */
export function agendaBlocks(a, getSong) {
  const list = playlistOf(a, getSong).map((i) => ({
    ...i,
    label: momentOf(i.part, i.moment, a),
  }));
  const mix = a.type === "mix";
  const out = [];
  for (const part of partsOf(a)) {
    const inPart = list.filter((i) => i.part === part);
    if (!inPart.length) continue;
    if (mix) out.push({ kind: "part", label: PART_LABEL[part] });
    const labels =
      part === "mis"
        ? momentsOf(a)
        : momentsOfPart(part, a) || [...new Set(inPart.map((i) => i.label))];
    for (const m of labels) {
      const songs = inPart.filter((i) => i.label === m).map(line);
      if (songs.length) out.push({ kind: "moment", label: momentLabel(m), songs });
    }
  }
  return out;
}

/** Texto plano en formato de bloc de notas. */
export function agendaText(a, getSong, { header = true } = {}) {
  const out = [];
  if (header) out.push(a.title, agendaWhen(a), "");
  for (const b of agendaBlocks(a, getSong)) {
    if (b.kind === "part") {
      out.push(b.label.toUpperCase(), "");
      continue;
    }
    if (b.songs.length === 1) out.push(`${b.label}: ${b.songs[0]}`);
    else {
      out.push(`${b.label}:`);
      b.songs.forEach((s) => out.push(`   • ${s}`));
    }
    out.push("");
  }
  return out.join("\n").trim();
}

/** Parte `text` en líneas que caben entre firstX/nextX y maxX. */
function wrapText(ctx, text, firstX, nextX, maxX) {
  const lines = [];
  let x = firstX;
  let cur = "";
  for (const w of String(text).split(" ")) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && x + ctx.measureText(next).width > maxX) {
      lines.push({ text: cur, x });
      cur = w;
      x = nextX;
    } else cur = next;
  }
  if (cur) lines.push({ text: cur, x });
  return lines;
}

/** Colores del tema que la persona tiene activo (modo claro/oscuro y paleta). */
export function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  return {
    bg: v("--bg", "#000000"),
    fg: v("--tx", "#FFFFFF"),
    muted: v("--mu", "#A9A7B4"),
    accent: v("--acc-tx", v("--acc", "#FFFFFF")),
  };
}

/** Captura PNG de la agenda con el estilo del bloc de notas (fondo negro). Devuelve un Blob. */
export async function agendaImage(a, getSong, { header = true } = {}) {
  try {
    await document.fonts?.ready;
  } catch {
    /* sin API de fuentes */
  }
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const W = 1080,
    PAD = 52,
    F = 40,
    LH = 56,
    GAP = 36,
    DOT_X = 150,
    TXT_X = 200;
  const { bg: BG, fg: FG, muted: MUTED, accent: ACC } = themeColors();
  const font = (style, size = F) => `${style} ${size}px ${family}`;
  const LABEL = font("italic 700"),
    BODY = font("400");

  const probe = document.createElement("canvas").getContext("2d");
  const ops = [];
  let y = PAD + F; // línea base de lo siguiente que se dibuje
  const add = (t, x, yy, f, color = FG, underline = false) =>
    ops.push({ t, x, y: yy, f, color, underline });

  if (header) {
    probe.font = font("700", 46);
    wrapText(probe, a.title, PAD, PAD, W - PAD).forEach((ln) => {
      add(ln.text, ln.x, y, font("700", 46));
      y += 60;
    });
    probe.font = font("400", 32);
    wrapText(probe, agendaWhen(a), PAD, PAD, W - PAD).forEach((ln) => {
      add(ln.text, ln.x, y, font("400", 32), MUTED);
      y += 44;
    });
    y += GAP;
  }

  for (const b of agendaBlocks(a, getSong)) {
    if (b.kind === "part") {
      add(b.label.toUpperCase(), PAD, y, font("800", 34), MUTED);
      y += LH + 8;
      continue;
    }
    probe.font = LABEL;
    const head = `${b.label}:`;
    const lw = probe.measureText(head).width;
    add(head, PAD, y, LABEL, FG, true);
    probe.font = BODY;
    if (b.songs.length === 1) {
      const lines = wrapText(probe, b.songs[0], PAD + lw + 16, PAD, W - PAD);
      lines.forEach((ln, n) => add(ln.text, ln.x, y + n * LH, BODY));
      y += lines.length * LH;
    } else {
      y += LH;
      for (const s of b.songs) {
        const lines = wrapText(probe, s, TXT_X, TXT_X, W - PAD);
        add("•", DOT_X, y, BODY, ACC);
        lines.forEach((ln, n) => add(ln.text, ln.x, y + n * LH, BODY));
        y += lines.length * LH;
      }
    }
    y += GAP;
  }

  const H = Math.max(...ops.map((o) => o.y), PAD) + 28 + PAD;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";
  for (const o of ops) {
    ctx.font = o.f;
    ctx.fillStyle = o.color;
    ctx.fillText(o.t, o.x, o.y);
    if (o.underline) {
      ctx.fillStyle = ACC;
      ctx.fillRect(o.x, o.y + 7, ctx.measureText(o.t).width, 2.5);
    }
  }
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}