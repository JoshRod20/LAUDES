import {
  AD_STRUCTURE,
  MOMENT_SWAPS,
  MASS_FORMATS,
  fixedMomentOf,
  momentsFor,
  normMoment,
  normPart,
} from "../config/constants";

/** Partes de una agenda en orden: una sola, o las 2-3 de una mixta. */
export const partsOf = (a) =>
  a.type === "mix"
    ? a.parts?.length
      ? [...new Set(a.parts.map(normPart))]
      : ["mis"]
    : [a.type];

/** Formato de la misa de una agenda ("normal" si no tiene). */
export const formatOf = (a) => (MASS_FORMATS[a?.format] ? a.format : "normal");

/** Momento de la misa válido para el formato: si no existe en él, su equivalente (Aleluya ↔ Honor y gloria…). */
export const fitMoment = (current, format) => {
  const list = momentsFor(format);
  const m = normMoment(current);
  if (list.includes(m)) return m;
  const alt = [].concat(MOMENT_SWAPS[m] || []).find((x) => list.includes(x));
  return alt || list[0];
};

/** Formato con el que se arman los momentos de la misa. */
export const massFormat = (a) =>
  a.format === "santisimo" && a.adEst ? "santisimo_est" : a.format;

/** Momentos entre los que se puede elegir en una parte, o null si su momento es fijo. */
export const momentsOfPart = (part, a) => {
  if (part === "mis") return momentsFor(massFormat(a));
  return part === "ad" && a.adEst ? AD_STRUCTURE : null;
};

/** Momento que le toca a un canto según la parte. */
export const momentOf = (part, current, a) => {
  const list = momentsOfPart(part, a);
  if (!list) return fixedMomentOf(part);
  if (part === "mis") return fitMoment(current, massFormat(a));
  return list.includes(current) ? current : "Adoración al Santísimo";
};

/**
 * Momento con el que se muestra un canto guardado: en la misa, el que corresponde al formato
 * (así "Aleluya/Meditación" de agendas antiguas se ve como "Aleluya"); en las demás partes, el guardado.
 */
export const shownMoment = (a, it, part = itemPart(a, it)) =>
  momentsOfPart(part, a) ? momentOf(part, it.moment, a) : normMoment(it.moment);

/** Sección de Inicio a la que pertenece: las mixtas van con las agendas normales. */
export const groupOf = (a) => (a.type === "mix" ? "mis" : a.type);

/** Parte a la que pertenece un canto (en agendas no mixtas es el propio tipo). */
export const itemPart = (a, it) => {
  const p = partsOf(a);
  const own = normPart(it.part);
  return a.type === "mix" ? (p.includes(own) ? own : p[0]) : a.type;
};

/** Reacomoda los cantos ya agregados cuando el coordinador cambia el tipo o las partes. */
export function migrateItems(
  old,
  type,
  parts,
  format = "normal",
  adEst = false,
) {
  const target = type === "mix" ? parts : [type];
  return (old.items || []).map((it) => {
    const prev = itemPart(old, it);
    const part = target.includes(prev) ? prev : target[0];
    const n = { ...it, moment: momentOf(part, it.moment, { format, adEst }) };
    delete n.part;
    if (type === "mix") n.part = part;
    return n;
  });
}

/**
 * Aplica un nuevo orden a un grupo de cantos sin tocar el resto de la agenda.
 * `order` son los índices (posiciones en `items`) del grupo, ya en el orden deseado:
 * los mismos "huecos" del arreglo se rellenan con los cantos en el nuevo orden.
 */
export function reorderGroup(items, order) {
  const slots = [...order].sort((a, b) => a - b);
  const next = [...items];
  slots.forEach((slot, n) => {
    next[slot] = items[order[n]];
  });
  return next;
}

/**
 * Momentos de la misa en el orden de esta agenda: primero los que el coordinador acomodó
 * (campo `momentOrder`) y, después, los demás en el orden litúrgico de siempre.
 */
export function momentsOf(a) {
  const all = momentsFor(massFormat(a));
  const mine = [
    ...new Set((a.momentOrder || []).map((m) => fitMoment(m, massFormat(a)))),
  ].filter((m) => all.includes(m));
  return [...mine, ...all.filter((m) => !mine.includes(m))];
}

/**
 * Nuevo orden completo de momentos cuando se mueven los que tienen cantos.
 * `full` es el orden actual de todos los momentos y `order` el nuevo orden de los que se ven:
 * los momentos vacíos conservan su lugar y los visibles se acomodan en los lugares de los visibles.
 */
export function reorderMoments(full, order) {
  const slots = full
    .map((m, i) => (order.includes(m) ? i : -1))
    .filter((i) => i >= 0);
  const next = [...full];
  slots.forEach((slot, n) => {
    next[slot] = order[n];
  });
  return next;
}

/**
 * Cantos de la agenda en el orden en que se cantan (el mismo del PDF): por parte, por momento
 * y, dentro del mismo momento, como los acomodó el coordinador. Cada canto trae su `ix` (posición real).
 */
export function playlistOf(a, getSong) {
  const parts = partsOf(a),
    moments = momentsOf(a);
  const rank = (i) => {
    const list = i.part === "mis" ? moments : momentsOfPart(i.part, a) || [];
    return parts.indexOf(i.part) * 100 + Math.max(0, list.indexOf(i.moment));
  };
  return (a.items || [])
    .map((it, ix) => {
      const part = itemPart(a, it);
      return {
        ...it,
        ix,
        moment: shownMoment(a, it, part), // agendas antiguas: "Aleluya/Meditación" → "Aleluya"
        part,
        song: getSong(it.songId),
      };
    })
    .filter((i) => i.song)
    .sort((x, y) => rank(x) - rank(y));
}
