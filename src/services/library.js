import { collection, doc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../config/firebase";
import { COL } from "../config/constants";
import { newId } from "../lib/id";
import { queued } from "./firestore";
import { isOther } from "../lib/category";

const norm = (t) =>
  String(t || "")
    .trim()
    .toLowerCase();

/** Copia de un canto ya registrado, como si se registrara desde cero en otra carpeta. */
const copyOf = (s, categoryId, subId) => ({
  title: s.title,
  key: s.key,
  minor: !!s.minor,
  capo: s.capo || 0,
  categoryId,
  subId,
  audioUrl: s.audioUrl || "",
  videoUrl: s.videoUrl || "",
  author: s.author || "",
  lyrics: s.lyrics || "",
  createdAt: Date.now(),
});

async function saveAll(items) {
  for (let i = 0; i < items.length; i += 400) {
    const b = writeBatch(db);
    items
      .slice(i, i + 400)
      .forEach((data) => b.set(doc(collection(db, COL.songs)), data));
    await queued(b.commit());
  }
}

/** Registra copias de estos cantos en una categoría / subcarpeta (subId "" en categorías sin subcarpetas). */
export const addSongs = (songs, catId, subId) =>
  saveAll(songs.map((s) => copyOf(s, catId, subId)));

/**
 * Registra subcarpetas completas en la categoría `cat`.
 *  groups  [{ name, songs }]  subcarpetas de origen (nombre y sus cantos)
 *  all     todos los cantos (para no repetir un canto con el mismo título en una subcarpeta que ya existe)
 * Cada subcarpeta se crea como nueva en `cat` (si ya hay una con ese nombre, se completa).
 * En una categoría sin subcarpetas ("otras") los cantos se registran directamente.
 */
export async function addSubfolders(cat, groups, all) {
  const subs = [...(cat.subs || [])];
  const items = [];
  for (const g of groups) {
    if (isOther(cat)) {
      items.push(...g.songs.map((s) => copyOf(s, cat.id, "")));
      continue;
    }
    let sub = subs.find((b) => norm(b.name) === norm(g.name));
    if (!sub) {
      sub = { id: newId(), name: g.name.trim() };
      subs.push(sub);
    }
    const have = new Set(
      all
        .filter((s) => s.categoryId === cat.id && s.subId === sub.id)
        .map((s) => norm(s.title)),
    );
    items.push(
      ...g.songs
        .filter((s) => !have.has(norm(s.title)))
        .map((s) => copyOf(s, cat.id, sub.id)),
    );
  }
  await Promise.all([
    subs.length !== (cat.subs || []).length
      ? queued(updateDoc(doc(db, COL.categories, cat.id), { subs }))
      : null,
    saveAll(items),
  ]);
  return items.length;
}