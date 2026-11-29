import { useSyncExternalStore } from "react";
import {
  getFont,
  getTextScale,
  setFont,
  setTextScale,
  subscribeTypography,
} from "../lib/typography";

/** const [scale, setScale] = useTextScale()  →  80 … 150 (100 = normal) */
export function useTextScale() {
  const scale = useSyncExternalStore(
    subscribeTypography,
    getTextScale,
    getTextScale,
  );
  return [scale, setTextScale];
}

/** const [font, setFont] = useFont()  →  "default" | "figtree" | … */
export function useFont() {
  const font = useSyncExternalStore(subscribeTypography, getFont, getFont);
  return [font, setFont];
}
