import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { COL } from "../config/constants";
import { purgeExpired } from "../services/maintenance";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// Último rol conocido en este dispositivo (solo para mostrar bien la interfaz mientras se verifica).
// La seguridad real la dan las reglas de Firestore, no este dato.
const ROLE_KEY = "laudes_role";
const readRole = () => {
  try {
    return JSON.parse(localStorage.getItem(ROLE_KEY));
  } catch {
    return null;
  }
};
const saveRole = (uid, admin) => {
  try {
    localStorage.setItem(
      ROLE_KEY,
      JSON.stringify({ uid: uid || null, admin: !!admin }),
    );
  } catch {
    /* sin almacenamiento */
  }
};

// Con red lenta no se espera al servidor más de este tiempo: se usa el último rol conocido
const withTimeout = (p, ms) =>
  Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
  ]);

// Es coordinador quien tiene un documento admins/{uid}.
const checkAdmin = async (u) => {
  if (!u) return false;
  try {
    return (
      await withTimeout(getDoc(doc(db, COL.admins, u.uid)), 5000)
    ).exists();
  } catch {
    // Sin conexión, red muy lenta y sin el documento en caché: se usa el último rol conocido de este usuario.
    const r = readRole();
    return r?.uid === u.uid ? !!r.admin : false;
  }
};

export function AuthProvider({ children }) {
  const hint = readRole();
  const [state, setState] = useState({
    user: null,
    isAdmin: !!hint?.admin,
    loading: true,
    known: !!hint, // true cuando ya se sabe (o se supone con seguridad) el rol
  });
  const seq = useRef(0);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        const n = ++seq.current;
        const isAdmin = await checkAdmin(u);
        if (n !== seq.current) return; // llegó un cambio de sesión más nuevo
        saveRole(u?.uid, isAdmin);
        setState({
          user: isAdmin ? u : null,
          isAdmin,
          loading: false,
          known: true,
        });
        if (isAdmin) purgeExpired().catch(() => {});
      }),
    [],
  );

  const login = async (email, password) => {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    if (!(await checkAdmin(user))) {
      await signOut(auth);
      throw new Error("not-admin");
    }
  };

  return (
    <Ctx.Provider value={{ ...state, login, logout: () => signOut(auth) }}>
      {children}
    </Ctx.Provider>
  );
}
