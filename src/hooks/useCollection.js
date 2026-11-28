import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase";

export default function useCollection(name) {
  const [state, setState] = useState({ data: [], loading: true, error: null });
  useEffect(() => onSnapshot(
    collection(db, name),
    snap => setState({ data: snap.docs.map(d => ({ id: d.id, ...d.data() })), loading: false, error: null }),
    error => setState({ data: [], loading: false, error })
  ), [name]);
  return state;
}
