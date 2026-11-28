import { FLASH_DAYS } from "../config/constants";
import { daysUntil, eventTime, formatLong, isExpired, nextOccurrence, toISO } from "./dates";

const recent = ts => Date.now() - (ts || 0) < FLASH_DAYS * 864e5;

/** Avisos flash: actividades a ≤2 días (o recién creadas) y avisos de los últimos 2 días. */
export function flashCandidates(events, notices) {
  const out = [];
  events.forEach(e => {
    if (isExpired(e)) return;
    const o = nextOccurrence(e), n = daysUntil(o);
    const text = `${formatLong(o)} · ${eventTime(e)}${e.place ? " · " + e.place : ""}`;
    if (n >= 0 && n <= FLASH_DAYS) out.push({ key: e.id + toISO(o), label: `Evento · ${n === 0 ? "hoy" : n === 1 ? "mañana" : "en 2 días"}`, title: e.title, text });
    else if (recent(e.createdAt)) out.push({ key: "c" + e.id, label: "Nuevo en el calendario", title: e.title, text });
  });
  notices.forEach(a => { if (recent(a.createdAt)) out.push({ key: a.id, label: "Aviso", title: a.title, text: a.message }); });
  return out;
}
