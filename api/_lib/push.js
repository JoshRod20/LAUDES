// Código de servidor compartido por las funciones de Vercel (lo que empieza con "_" no es una ruta).
import { createHash } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import webpush from "web-push";

const SUBS = "pushSubs";

function env(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Falta la variable de entorno ${name}`);
  return v;
}

function app() {
  return (
    getApps()[0] ||
    initializeApp({
      credential: cert(JSON.parse(env("FIREBASE_SERVICE_ACCOUNT"))),
    })
  );
}
export const db = () => getFirestore(app());
export const auth = () => getAuth(app());

// Solo se aceptan direcciones de los servicios push de los navegadores
const HOSTS = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge, Android
  /\.push\.services\.mozilla\.com$/, // Firefox
  /\.push\.apple\.com$/, // Safari, iPhone
  /\.notify\.windows\.com$/, // Edge en Windows
];
export function validEndpoint(endpoint) {
  try {
    const u = new URL(endpoint);
    return (
      u.protocol === "https:" &&
      endpoint.length < 2000 &&
      HOSTS.some((h) => h.test(u.hostname))
    );
  } catch {
    return false;
  }
}

const subRef = (endpoint) =>
  db()
    .collection(SUBS)
    .doc(createHash("sha256").update(endpoint).digest("hex"));

export const saveSub = ({ endpoint, keys }) =>
  subRef(endpoint).set({
    endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
    updatedAt: Date.now(),
  });
export const deleteSub = (endpoint) => subRef(endpoint).delete();

/** Envía la notificación a todos los dispositivos suscritos y borra las suscripciones muertas. */
export async function sendToAll(payload) {
  const options = {
    vapidDetails: {
      subject: env("VAPID_SUBJECT"),
      publicKey: env("VITE_VAPID_PUBLIC_KEY"),
      privateKey: env("VAPID_PRIVATE_KEY"),
    },
    TTL: 60 * 60 * 24, // si el teléfono está apagado, se entrega durante 24 h
    urgency: "high",
    timeout: 8000,
  };
  const docs = (await db().collection(SUBS).get()).docs;
  const body = JSON.stringify(payload);
  let sent = 0;
  for (let i = 0; i < docs.length; i += 50) {
    await Promise.all(
      docs.slice(i, i + 50).map(async (d) => {
        const { endpoint, keys } = d.data();
        try {
          await webpush.sendNotification({ endpoint, keys }, body, options);
          sent++;
        } catch (e) {
          if (e.statusCode === 404 || e.statusCode === 410)
            await d.ref.delete();
          else console.error("push:", e.statusCode || e.message);
        }
      }),
    );
  }
  return { sent, total: docs.length };
}
