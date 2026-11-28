import { collection, getDocs, query, where, writeBatch } from "firebase/firestore";
import { db } from "../config/firebase";
import { COL } from "../config/constants";
import { historyLimit, isExpired, toISO } from "../lib/dates";

/** Se ejecuta al entrar el coordinador: borra agendas de más de 3 meses y actividades vencidas. */
export async function purgeExpired() {
  const b = writeBatch(db);
  let n = 0;
  const old = await getDocs(query(collection(db, COL.agendas), where("dateTime", "<", toISO(historyLimit()) + "T00:00")));
  old.forEach(d => { b.delete(d.ref); n++; });
  const evs = await getDocs(collection(db, COL.events));
  evs.forEach(d => { if (isExpired(d.data())) { b.delete(d.ref); n++; } });
  if (n) await b.commit();
}
