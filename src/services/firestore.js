import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { COL } from "../config/constants";

export const create = (col, data) =>
  addDoc(collection(db, col), { ...data, createdAt: Date.now() });
export const update = (col, id, data) => updateDoc(doc(db, col, id), data);
export const remove = (col, id) => deleteDoc(doc(db, col, id));

/** Guarda el orden de las actividades fijadas (0, 1, 2…). Si se pasa pinId, esa actividad se fija en el mismo paso. */
export function saveEventOrder(ids, pinId) {
  const b = writeBatch(db);
  ids.forEach((id, i) =>
    b.update(
      doc(db, COL.events, id),
      id === pinId ? { order: i, pinned: true } : { order: i },
    ),
  );
  return b.commit();
}
