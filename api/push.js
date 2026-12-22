// POST /api/push  →  { action: "subscribe" | "unsubscribe" | "notify" }
import {
  auth,
  db,
  deleteSub,
  saveSub,
  sendToAll,
  validEndpoint,
} from "./_lib/push.js";
import { hour12 } from "./_lib/dates.js";

const KINDS = {
  notice: {
    col: "notices",
    payload: (n) => ({
      title: `${n.updatedAt ? "Aviso actualizado" : "Aviso"}: ${n.title}`,
      body: String(n.message || "").slice(0, 300),
    }),
  },
  event: {
    col: "events",
    payload: (e) => ({
      title: `${e.updatedAt ? "Actividad actualizada" : "Nueva actividad"}: ${e.title}`,
      body: [e.date.split("-").reverse().join("/"), hour12(e.time), e.place]
        .filter(Boolean)
        .join(" · "),
    }),
  },
};

/** Solo el coordinador (documento admins/{uid}) puede enviar notificaciones. */
async function isAdmin(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) return false;
  let uid;
  try {
    ({ uid } = await auth().verifyIdToken(token));
  } catch {
    return false;
  }
  return (await db().collection("admins").doc(uid).get()).exists;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { action, subscription, endpoint, kind, id } = req.body || {};
  try {
    if (action === "subscribe") {
      const { p256dh, auth: key } = subscription?.keys || {};
      const ok = (k) => typeof k === "string" && k.length > 0 && k.length < 200;
      if (!validEndpoint(subscription?.endpoint) || !ok(p256dh) || !ok(key))
        return res.status(400).json({ error: "subscription" });
      await saveSub(subscription);
      return res.status(200).json({ ok: true });
    }
    if (action === "unsubscribe") {
      if (!validEndpoint(endpoint))
        return res.status(400).json({ error: "endpoint" });
      await deleteSub(endpoint);
      return res.status(200).json({ ok: true });
    }
    if (action === "notify") {
      if (!(await isAdmin(req)))
        return res.status(403).json({ error: "forbidden" });
      const k = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
      if (!k || typeof id !== "string" || !/^[\w-]{1,128}$/.test(id))
        return res.status(400).json({ error: "request" });
      // El texto se lee de Firestore; cada versión guardada se notifica una sola vez
      const ref = db().collection(k.col).doc(id);
      const data = await db().runTransaction(async (t) => {
        const snap = await t.get(ref);
        if (!snap.exists) return null;
        const d = snap.data();
        const version = d.updatedAt || d.createdAt || 0;
        if (d.notifiedVersion === version) return null;
        t.update(ref, { notifiedVersion: version });
        return d;
      });
      if (!data) return res.status(409).json({ error: "already-or-missing" });
      const result = await sendToAll({
        ...k.payload(data),
        url: "/calendario",
        tag: `${kind}-${id}`,
      });
      return res.status(200).json(result);
    }
    return res.status(400).json({ error: "action" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "server" });
  }
}
