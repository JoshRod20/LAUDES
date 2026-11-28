import { useSyncExternalStore } from "react";
import { getNotation, setNotation, subscribeNotation } from "../lib/notation";

/** const [notation, setNotation] = useNotation();  →  "es" | "en" */
export default function useNotation() {
  const notation = useSyncExternalStore(
    subscribeNotation,
    getNotation,
    getNotation,
  );
  return [notation, setNotation];
}
