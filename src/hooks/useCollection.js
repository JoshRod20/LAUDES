import { useEffect, useState } from "react";
import { collection, getDocsFromCache, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase";

/**
 * Cada colección (agendas, cantos, avisos…) se guarda en tres lugares para que SIEMPRE haya algo
 * que mostrar aunque la red esté caída o muy lenta:
 *  1. Copia propia en el dispositivo (localStorage): se lee al instante, antes de pintar la pantalla.
 *  2. Caché de Firestore (IndexedDB): se lee sin esperar a la red.
 *  3. Servidor: cuando responde, sus datos reemplazan a los anteriores y actualizan la copia.
 */
const KEY = (name) => `laudes_cache_${name}`;

const readLocal = (name) => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY(name)));
    return Array.isArray(r) ? r : null;
  } catch {
    return null;
  }
};

const writeLocal = (name, data) => {
  try {
    localStorage.setItem(KEY(name), JSON.stringify(data));
  } catch {
    /* sin espacio o sin almacenamiento: queda la caché de Firestore */
  }
};

const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

export default function useCollection(name) {
  const [state, setState] = useState(() => {
    const local = readLocal(name);
    return { data: local || [], loading: !local, error: null };
  });

  useEffect(() => {
    const ref = collection(db, name);
    const hadLocal = !!readLocal(name);
    let live = false; // ya llegó algo por la suscripción en tiempo real

    // Caché de Firestore: no espera a la red. Solo sirve si todavía no hay nada que mostrar.
    getDocsFromCache(ref)
      .then((snap) => {
        if (live || snap.empty) return;
        setState((s) =>
          s.loading || !s.data.length
            ? { data: toList(snap), loading: false, error: null }
            : s,
        );
      })
      .catch(() => {});

    return onSnapshot(
      ref,
      (snap) => {
        const data = toList(snap);
        // Una respuesta vacía que sale solo del caché (aún sin datos del servidor) no borra lo que ya se mostraba
        if (snap.metadata.fromCache && !data.length && hadLocal) return;
        live = true;
        setState({ data, loading: false, error: null });
        writeLocal(name, data);
      },
      // Si falla, se conserva lo que ya se estaba mostrando en vez de vaciar la pantalla
      (error) => setState((s) => ({ ...s, loading: false, error })),
    );
  }, [name]);

  return state;
}
