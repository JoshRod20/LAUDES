import { waitForPendingWrites } from "firebase/firestore";
import { auth, db } from "../config/firebase";

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;
const FLAG = "laudes_push"; // "on" cuando este dispositivo activó las notificaciones
const EVENT = "laudes:push";

export const pushSupported = () =>
  !!KEY &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

const readFlag = () => {
  try {
    return localStorage.getItem(FLAG) === "on";
  } catch {
    return false;
  }
};
const saveFlag = (on) => {
  try {
    localStorage.setItem(FLAG, on ? "on" : "off");
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(EVENT));
};

export const pushEnabled = () =>
  pushSupported() && Notification.permission === "granted" && readFlag();
export const onPushChange = (fn) => {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
};

async function api(body, token) {
  const r = await fetch("/api/push", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`push-${r.status}`);
  return r.json();
}

const registration = () =>
  Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, no) => setTimeout(() => no(new Error("no-sw")), 10000)),
  ]);

const toBytes = (b64) =>
  Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0),
  );

async function subscribe() {
  const reg = await registration();
  const key = toBytes(KEY);
  let sub = await reg.pushManager.getSubscription();
  // Una suscripción hecha con otras claves VAPID ya no sirve: se vuelve a crear
  const old = sub?.options?.applicationServerKey;
  if (old && new Uint8Array(old).join() !== key.join()) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ||= await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
  await api({ action: "subscribe", subscription: sub.toJSON() });
  return sub;
}

/** Debe llamarse desde un toque del usuario (lo exige el navegador). */
export async function enablePush() {
  if ((await Notification.requestPermission()) !== "granted")
    throw new Error("denied");
  await subscribe();
  saveFlag(true);
}

export async function disablePush() {
  const reg = await registration();
  const sub = await reg.pushManager.getSubscription();
  if (sub) {
    await sub.unsubscribe();
    // Si falla por falta de red, el servidor la borra solo en el siguiente envío
    await api({ action: "unsubscribe", endpoint: sub.endpoint }).catch(
      () => {},
    );
  }
  saveFlag(false);
}

/** Al abrir la app: renueva la suscripción por si el navegador la cambió. */
export function syncPush() {
  if (pushEnabled()) subscribe().catch(() => {});
}

/** Envía la notificación de un aviso o actividad recién publicados (solo coordinador). */
export async function notifyPublished(kind, id) {
  await waitForPendingWrites(db); // primero debe estar guardado en el servidor
  const token = await auth.currentUser.getIdToken();
  return api({ action: "notify", kind, id }, token);
}

/** Espera un mensaje del service worker. Devuelve null si no llega a tiempo. */
function nextMessage(match, ms) {
  return new Promise((resolve) => {
    const done = (value) => {
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener("message", onMessage);
      resolve(value);
    };
    const onMessage = (e) => match(e.data || {}) && done(e.data);
    const timer = setTimeout(() => done(null), ms);
    navigator.serviceWorker.addEventListener("message", onMessage);
    navigator.serviceWorker.startMessages();
  });
}

/** Recorre todo el camino de una notificación en este teléfono y dice dónde falla. */
export async function testPush() {
  if (Notification.permission !== "granted")
    return "Falta el permiso de notificaciones.";
  const reg = await registration();

  const pong = nextMessage((m) => m.type === "laudes-pong", 4000);
  reg.active.postMessage({ type: "laudes-ping" });
  if (!(await pong))
    return "Falla 1: la app no tiene cargado el código de notificaciones. Ciérrala por completo y ábrela otra vez.";

  let sub;
  try {
    sub = await subscribe();
  } catch (e) {
    return `Falla 2: no se pudo registrar el teléfono (${e.message}).`;
  }

  const arrived = nextMessage((m) => m.type === "laudes-push" && m.test, 25000);
  const r = await fetch("/api/probar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  });
  if (!r.ok) {
    const { error } = await r.json().catch(() => ({}));
    return `Falla 3: el envío fue rechazado (${error || r.status}).`;
  }

  const msg = await arrived;
  if (!msg)
    return "Falla 4: se envió, pero no llegó al teléfono. Revisa internet, el ahorro de datos o prueba con datos móviles.";
  if (msg.error)
    return `Falla 5: llegó, pero no se pudo mostrar (${msg.error}).`;
  return "Llegó correctamente. Si no la viste, el teléfono la está ocultando: revisa las notificaciones de Chrome y de LAUDES.";
}
