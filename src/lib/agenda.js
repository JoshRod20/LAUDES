import { AGENDA_TYPES, MOMENTS, normMoment } from "../config/constants";

/** Partes de una agenda en orden: una sola, o las 2-3 de una mixta. */
export const partsOf = (a) =>
  a.type === "mix" ? (a.parts?.length ? a.parts : ["mis"]) : [a.type];

/** Momento que le toca a un canto según la parte (adoración/animación son fijos). */
export const momentOf = (part, current) =>
  AGENDA_TYPES[part]?.moment ||
  (MOMENTS.includes(normMoment(current)) ? normMoment(current) : MOMENTS[0]);

/** Sección de Inicio a la que pertenece: las mixtas van con las agendas normales. */
export const groupOf = (a) => (a.type === "mix" ? "mis" : a.type);

/** Parte a la que pertenece un canto (en agendas no mixtas es el propio tipo). */
export const itemPart = (a, it) => {
  const p = partsOf(a);
  return a.type === "mix" ? (p.includes(it.part) ? it.part : p[0]) : a.type;
};

/** Reacomoda los cantos ya agregados cuando el coordinador cambia el tipo o las partes. */
export function migrateItems(old, type, parts) {
  const target = type === "mix" ? parts : [type];
  return (old.items || []).map((it) => {
    const prev = itemPart(old, it);
    const part = target.includes(prev) ? prev : target[0];
    const n = { ...it, moment: momentOf(part, it.moment) };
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
  const mine = [...new Set((a.momentOrder || []).map(normMoment))].filter((m) =>
    MOMENTS.includes(m),
  );
  return [...mine, ...MOMENTS.filter((m) => !mine.includes(m))];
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
  const rank = (i) =>
    parts.indexOf(i.part) * 100 + Math.max(0, moments.indexOf(i.moment));
  return (a.items || [])
    .map((it, ix) => ({
      ...it,
      ix,
      moment: normMoment(it.moment), // agendas antiguas: "Aleluya" y "Meditación" ahora son "Aleluya/Meditación"
      part: itemPart(a, it),
      song: getSong(it.songId),
    }))
    .filter((i) => i.song)
    .sort((x, y) => rank(x) - rank(y));
}
