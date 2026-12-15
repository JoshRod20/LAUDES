import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);

// Caché persistente: agendas, cantos, avisos y actividades quedan guardados en el dispositivo
// y la app sigue funcionando sin conexión o con red muy lenta.
// Detección automática de "long polling": en redes lentas, saturadas o con proxy, la conexión
// en tiempo real se atora; con esto Firestore cambia solo a un método más tolerante.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
  experimentalAutoDetectLongPolling: true,
});

// Pide al navegador que NO borre lo guardado (agendas y cantos) cuando el teléfono se queda sin espacio.
try {
  navigator.storage?.persist?.();
} catch {
  /* el navegador no lo permite: se sigue con el almacenamiento normal */
}
