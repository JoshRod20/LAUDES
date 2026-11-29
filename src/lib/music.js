import { stripHeads } from "./lyricFormat";
import { getNotation } from "./notation";

/* ───────────────────────── Notas y tonos ───────────────────────── */

/** Tonos que se pueden elegir (solo sostenidos; son los valores que se guardan en Firestore). */
export const NOTES = [
  "Do",
  "Do#",
  "Re",
  "Re#",
  "Mi",
  "Fa",
  "Fa#",
  "Sol",
  "Sol#",
  "La",
  "La#",
  "Si",
];

const NOTES_EN = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const BASE_ES = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, sí: 11 };
const BASE_EN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const mod12 = (n) => ((n % 12) + 12) % 12;
const accidental = (a) =>
  a === "#" || a === "♯" ? 1 : a === "b" || a === "♭" ? -1 : 0;

/** Número de semitono (0-11) de un nombre de nota ("Do", "Sib", "F#", "Mi#"…) o null si no es válido. */
export function noteIndex(name) {
  const r = parseRoot(String(name || "").trim());
  return r && r.rest === "" ? r.index : null;
}

/**
 * Lee la nota al inicio de un texto.
 * Acepta notación española (Do Re Mi Fa Sol La Si, en mayúsculas o minúsculas, con o sin tilde)
 * e inglesa (C D E F G A B), con # b ♯ ♭.
 */
function parseRoot(s) {
  let m = s.match(/^(do|re|mi|fa|sol|la|s[ií])([#♯b♭])?/i);
  if (m) {
    const base = BASE_ES[m[1].toLowerCase()];
    return {
      index: mod12(base + accidental(m[2])),
      lang: "es",
      rest: s.slice(m[0].length),
    };
  }
  m = s.match(/^([A-G])([#♯b♭])?/);
  if (m)
    return {
      index: mod12(BASE_EN[m[1]] + accidental(m[2])),
      lang: "en",
      rest: s.slice(m[0].length),
    };
  return null;
}

/** Lo que puede ir después de la nota: m, 7, maj7, sus4, dim, add9, (b5), +, °… Evita confundir "Refrán" o "Solo" con acordes. */
const SUFFIX =
  /^(?:maj|min|dim|aug|sus|add|alt|m|M|\d|[#b♯♭]|[+\-°ºø]|[(),.])*$/;

/** Nombre de una nota (0-11) con sostenidos, en cifrado español ("es") o inglés ("en"). */
export const noteName = (index, notation = "es") =>
  (notation === "en" ? NOTES_EN : NOTES)[mod12(index)];

/** Interpreta un acorde completo ("Lam7/Sol#"). Devuelve null si no parece un acorde. */
function parseChord(raw) {
  const s = String(raw || "").replace(/\s+/g, "");
  if (!s) return null;
  const [main, ...basses] = s.split("/");
  const root = parseRoot(main);
  if (!root || !SUFFIX.test(root.rest)) return null;
  const bass = [];
  for (const b of basses) {
    const br = parseRoot(b);
    if (!br || br.rest !== "") return null;
    bass.push(br);
  }
  return { root, bass };
}

/** ¿El texto entre corchetes es un acorde? (para distinguirlo de [Coro], [Refrán], [x2]…) */
export const isChord = (text) => parseChord(text) !== null;

/**
 * Transpone un acorde `steps` semitonos y lo escribe con sostenidos y en el cifrado pedido,
 * sin importar cómo lo escribió el coordinador (Sib → La# o A#; G → Sol o G).
 * - Si no es un acorde (ej. "Refrán") lo devuelve igual.
 * - `notation`: "es" (Do Re Mi) o "en" (C D E). Por defecto, la que eligió la persona.
 */
export function transposeChord(chord, steps = 0, notation = getNotation()) {
  const text = String(chord ?? "").trim();
  const p = parseChord(text);
  if (!p) return text;
  const n = Number.isFinite(Number(steps)) ? Number(steps) : 0;
  const { root, bass } = p;
  const out = noteName(root.index + n, notation) + root.rest;
  return [out, ...bass.map((b) => noteName(b.index + n, notation))].join("/");
}

/** Semitonos para ir del tono `a` al tono `b`, entre -5 y +6. Si algún tono no es válido devuelve 0. */
export const semitones = (a, b) => {
  const x = noteIndex(a),
    y = noteIndex(b);
  if (x === null || y === null) return 0;
  const d = mod12(y - x);
  return d > 6 ? d - 12 : d;
};

/** Mueve un tono `d` semitonos y devuelve uno de la lista NOTES. */
export const shiftKey = (k, d) => {
  const i = noteIndex(k);
  return i === null ? k : NOTES[mod12(i + d)];
};

/** ¿Es un tono válido? (acepta también bemoles guardados antes, como "Sib") */
export const isKey = (k) => noteIndex(k) !== null;

/** Escribe un tono con sostenidos en español: "Sib" → "La#", "Mib" → "Re#". Si no es válido lo devuelve igual. */
export const toSharp = (k) => {
  const i = noteIndex(k);
  return i === null ? k : NOTES[i];
};

/** Nombre del tono para mostrar: "La#m", o "A#m" si la persona eligió cifrado inglés. */
export const keyName = (song, k, notation = getNotation()) => {
  const i = noteIndex(k);
  return (i === null ? k : noteName(i, notation)) + (song?.minor ? "m" : "");
};

/* ───────────────────────── Letra con acordes ───────────────────────── */

export const stripChords = (t) =>
  stripHeads(t)
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\*\*|__/g, "");

/** "[Re]Hola [Sol]mundo" -> [{chord:"Re",text:"Hola "},{chord:"Sol",text:"mundo"}] */
export function parseLine(line) {
  const out = [];
  String(line || "")
    .split("[")
    .forEach((p, i) => {
      if (i === 0) {
        if (p) out.push({ chord: "", text: p });
        return;
      }
      const j = p.indexOf("]");
      out.push(
        j < 0
          ? { chord: "", text: "[" + p }
          : { chord: p.slice(0, j).trim(), text: p.slice(j + 1) },
      );
    });
  return out;
}

/** Trastes que se pueden elegir para el capotrasto. */
export const FRETS = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * Traste del capotrasto que se usa: 0 = sin capotrasto.
 * `capo` es el valor guardado en el canto de la agenda; si ese canto no lo trae
 * (agendas anteriores), se usa el del propio canto del cancionero.
 */
export const capoOf = (song, capo) => {
  const n = Number(capo ?? song?.capo);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

/** "Capo: 3", o "" si no se usa capotrasto (así no se muestra nada). */
export const capoText = (song, capo) => {
  const n = capoOf(song, capo);
  return n ? `Capo: ${n}` : "";
};