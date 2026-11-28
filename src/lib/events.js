import { REPEAT } from "../config/constants";
import { nextOccurrence } from "./dates";

/** [clave, singular, plural] de cada unidad de repetición. */
export const UNITS = [
  ["d", "día", "días"],
  ["w", "semana", "semanas"],
  ["m", "mes", "meses"],
  ["y", "año", "años"],
];

/** Fijadas primero (en su orden manual) y luego por próxima fecha. */
export const sortEvents = (events) =>
  events
    .map((e) => ({ e, o: nextOccurrence(e) }))
    .sort(
      (a, b) =>
        !!b.e.pinned - !!a.e.pinned ||
        (a.e.pinned ? (a.e.order ?? -1) - (b.e.order ?? -1) : 0) ||
        a.o - b.o,
    )
    .map((x) => x.e);

/** "Todos los días", "Cada semana", "Cada 2 meses"… */
export function repeatLabel(e) {
  const u = UNITS.find((x) => x[0] === e.repeat);
  if (!u) return "";
  const n = Math.max(1, parseInt(e.every) || 1);
  return n === 1 ? REPEAT[e.repeat] : `Cada ${n} ${u[2]}`;
}
