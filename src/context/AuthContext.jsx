import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { COL } from "../config/constants";
import { purgeExpired } from "../services/maintenance";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// Es coordinador quien tiene un documento admins/{uid}.
const checkAdmin = async u => {
  if (!u) return false;
  try { return (await getDoc(doc(db, COL.admins, u.uid))).exists(); } catch { return false; }
};

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, isAdmin: false, loading: true });
  useEffect(() => onAuthStateChanged(auth, async u => {
    const isAdmin = await checkAdmin(u);
    setState({ user: isAdmin ? u : null, isAdmin, loading: false });
    if (isAdmin) purgeExpired().catch(() => {});
  }), []);
  const login = async (email, password) => {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    if (!(await checkAdmin(user))) { await signOut(auth); throw new Error("not-admin"); }
  };
  return <Ctx.Provider value={{ ...state, login, logout: () => signOut(auth) }}>{children}</Ctx.Provider>;
}
