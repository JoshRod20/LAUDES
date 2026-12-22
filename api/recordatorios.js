// Tarea diaria de Vercel (ver "crons" en vercel.json): recuerda las actividades de mañana.
import { db, sendToAll } from "./_lib/push.js";
import { addDays, hour12, occursOn, todayISO } from "./_lib/dates.js";

export default async function handler(req, res) {
  // Vercel envía este encabezado automáticamente cuando existe la variable CRON_SECRET
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`)
    return res.status(401).json({ error: "unauthorized" });

  try {
    const tomorrow = addDays(todayISO(), 1);
    const snap = await db().collection("events").get();
    const due = snap.docs.filter((d) => {
      const e = d.data();
      return e.remindedFor !== tomorrow && occursOn(e, tomorrow);
    });
    for (const d of due) {
      const e = d.data();
      await sendToAll({
        title: `Mañana: ${e.title}`,
        body: [hour12(e.time), e.place].filter(Boolean).join(" · "),
        url: "/calendario",
        tag: `recordatorio-${d.id}`,
      });
      await d.ref.update({ remindedFor: tomorrow });
    }
    return res.status(200).json({ date: tomorrow, reminders: due.length });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server" });
  }
}
