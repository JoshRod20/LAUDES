// Fechas para los recordatorios. El servidor trabaja en UTC, así que "hoy" se calcula en la zona del coro.
// Misma regla de repetición que nextOccurrence() en src/lib/dates.js.
export const TIME_ZONE = "America/Managua";

const DAY = 864e5;
const parse = (iso) => new Date(iso + "T00:00:00Z");
export const toISO = (d) => d.toISOString().slice(0, 10);

export const todayISO = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
export const addDays = (iso, n) =>
  toISO(new Date(parse(iso).getTime() + n * DAY));

/** ¿La actividad ocurre en la fecha `iso`? */
export function occursOn(e, iso) {
  const b = parse(e.date),
    t = parse(iso);
  if (e.date === iso) return true;
  if (!e.repeat || b > t) return false;
  const k = Math.max(1, parseInt(e.every) || 1);
  if (e.repeat === "d" || e.repeat === "w") {
    const step = k * (e.repeat === "w" ? 7 : 1);
    return Math.round((t - b) / DAY) % step === 0;
  }
  const months =
    (t.getUTCFullYear() - b.getUTCFullYear()) * 12 +
    t.getUTCMonth() -
    b.getUTCMonth();
  if (months % (e.repeat === "m" ? k : k * 12) !== 0) return false;
  // Un día 31 cae el último día en los meses más cortos
  const last = new Date(
    Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return t.getUTCDate() === Math.min(b.getUTCDate(), last);
}

export function hour12(time = "19:00") {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}
