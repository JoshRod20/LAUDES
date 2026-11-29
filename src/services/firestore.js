import {
  collection,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { COL } from "../config/constants";

/** Si el servidor no responde en este tiempo, se considera "en cola" (mala señal). */
const WAIT_MS = 4000;

export const isOffline = () =>
  typeof navigator !== "undefined" && navigator.onLine === false;

const notifyQueued = () => window.dispatchEvent(new Event("laudes:queued"));

/**
 * Envuelve una escritura de Firestore. Sin conexión (o con señal muy mala) no deja la
 * pantalla esperando: la escritura queda en la cola local, se avisa al usuario y la
 * promesa se resuelve. Firestore la envía solo cuando vuelve internet.
 */
export function queued(p) {
  if (isOffline()) {
    p.catch(() => {});
    notifyQueued();
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      notifyQueued();
      resolve();
    }, WAIT_MS);
    p.then(
      () => {
        clearTimeout(t);
        resolve();
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

export const create = (col, data) => {
  const ref = doc(collection(db, col));
  return queued(setDoc(ref, { ...data, createdAt: Date.now() })).then(
    () => ref,
  );
};
export const update = (col, id, data) =>
  queued(updateDoc(doc(db, col, id), data));
export const remove = (col, id) => queued(deleteDoc(doc(db, col, id)));

/** Guarda el orden de las actividades fijadas (0, 1, 2…). Si se pasa pinId, esa actividad se fija en el mismo paso. */
export function saveEventOrder(ids, pinId) {
  const b = writeBatch(db);
  ids.forEach((id, i) =>
    b.update(
      doc(db, COL.events, id),
      id === pinId ? { order: i, pinned: true } : { order: i },
    ),
  );
  return queued(b.commit());
}
