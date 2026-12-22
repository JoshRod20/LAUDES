import { HISTORY_MONTHS } from "../config/constants";

export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
export const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const historyLimit = () => {
  const d = startOfToday();
  d.setMonth(d.getMonth() - HISTORY_MONTHS);
  return d;
};
/**
 * Una agenda pasa al historial a la hora con la que está registrada, al día siguiente.
 * Si se restablece cuando ese momento ya pasó, sale la próxima vez que llegue esa hora.
 * El coordinador también puede pasarla a mano (archivedAt).
 */
const DAY = 864e5;
export const expiresAt = (a, restoredAt = a.restoredAt || 0) => {
  const end = new Date(a.dateTime).getTime() + DAY;
  return restoredAt < end
    ? end
    : end + (Math.floor((restoredAt - end) / DAY) + 1) * DAY;
};
export const isFuture = (a) => !a.archivedAt && Date.now() < expiresAt(a);
export const isPast = (a) =>
  !isFuture(a) && new Date(a.dateTime) >= historyLimit();
export const daysUntil = (d) => Math.round((d - startOfToday()) / 864e5);
/** Una actividad sin repetición y sin fijar se quita al pasar su fecha. */
export const isExpired = (e) =>
  !e.repeat && !e.pinned && new Date(e.date + "T00:00") < startOfToday();

/** Próxima fecha de una actividad. repeat: d=días, w=semanas, m=meses, y=años; every: cada cuántos (1, 2, 3…). */
export function nextOccurrence(e) {
  const t = startOfToday(),
    b = new Date(e.date + "T00:00");
  if (b >= t || !e.repeat) return b;
  const k = Math.max(1, parseInt(e.every) || 1);
  if (e.repeat === "d" || e.repeat === "w") {
    const step = k * (e.repeat === "w" ? 7 : 1);
    const n = Math.ceil(Math.round((t - b) / 864e5) / step);
    return new Date(b.getFullYear(), b.getMonth(), b.getDate() + step * n);
  }
  const m = e.repeat === "m";
  for (let i = k; ; i += k) {
    const y = b.getFullYear() + (m ? 0 : i),
      mo = b.getMonth() + (m ? i : 0);
    const x = new Date(
      y,
      mo,
      Math.min(b.getDate(), new Date(y, mo + 1, 0).getDate()),
    );
    if (x >= t) return x;
  }
}

export const formatLong = (d) => {
  const s = new Date(d).toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return s[0].toUpperCase() + s.slice(1);
};
export const formatTime = (d) => {
  const x = new Date(d),
    h = x.getHours();
  return `${h % 12 || 12}:${String(x.getMinutes()).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
};
export const eventTime = (e) => formatTime(`2000-01-01T${e.time || "19:00"}`);
export const agendaWhen = (a) =>
  `${formatLong(a.dateTime)} · ${formatTime(a.dateTime)}${a.place ? " · " + a.place : ""}`;