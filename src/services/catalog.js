import {
  collection,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { queued } from "./firestore";
import { COL } from "../config/constants";

export async function deleteCategory(id) {
  const snap = await getDocs(
    query(collection(db, COL.songs), where("categoryId", "==", id)),
  );
  const b = writeBatch(db);
  snap.forEach((d) => b.delete(d.ref));
  b.delete(doc(db, COL.categories, id));
  await queued(b.commit());
}

export async function deleteSubfolder(cat, subId) {
  const snap = await getDocs(
    query(
      collection(db, COL.songs),
      where("categoryId", "==", cat.id),
      where("subId", "==", subId),
    ),
  );
  const b = writeBatch(db);
  snap.forEach((d) => b.update(d.ref, { subId: "" }));
  b.update(doc(db, COL.categories, cat.id), {
    subs: cat.subs.filter((s) => s.id !== subId),
  });
  await queued(b.commit());
}

/** Guarda el orden manual de las categorías (0, 1, 2…). */
export async function saveCategoryOrder(ids) {
  const b = writeBatch(db);
  ids.forEach((id, i) => b.update(doc(db, COL.categories, id), { order: i }));
  await queued(b.commit());
}