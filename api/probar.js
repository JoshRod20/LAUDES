// POST /api/probar { endpoint }  →  envía una notificación de prueba solo a ese dispositivo.
import { createHash } from "node:crypto";
import webpush from "web-push";
import { db, validEndpoint } from "./_lib/push.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { endpoint } = req.body || {};
  if (!validEndpoint(endpoint))
    return res.status(400).json({ error: "endpoint" });
  try {
    const id = createHash("sha256").update(endpoint).digest("hex");
    const snap = await db().collection("pushSubs").doc(id).get();
    if (!snap.exists) return res.status(404).json({ error: "no-registrado" });
    await webpush.sendNotification(
      { endpoint, keys: snap.data().keys },
      JSON.stringify({
        title: "Prueba de LAUDES",
        body: "Las notificaciones funcionan en este teléfono",
        tag: "prueba",
        test: true,
      }),
      {
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT,
          publicKey: process.env.VITE_VAPID_PUBLIC_KEY,
          privateKey: process.env.VAPID_PRIVATE_KEY,
        },
        TTL: 60,
        urgency: "high",
        timeout: 8000,
      },
    );
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("probar:", e.statusCode || "", e.body || e.message);
    return res.status(502).json({ error: String(e.statusCode || e.message) });
  }
}
