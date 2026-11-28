import { stripChords } from "./music";
export const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const byTitle = list => [...list].sort((a, b) => a.title.localeCompare(b.title, "es"));
/** Filtra por nombre o contenido (letra sin acordes), sin distinguir acentos. */
export const filterSongs = (songs, q) => {
  const n = norm(q);
  return n ? songs.filter(s => norm(s.title + " " + stripChords(s.lyrics)).includes(n)) : songs;
};
export const isHttpUrl = u => !u || /^https?:\/\//i.test(u);
