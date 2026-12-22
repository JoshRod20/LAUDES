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
  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(KEY),
    }));
  await api({ action: "subscribe", subscription: sub.toJSON() });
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
