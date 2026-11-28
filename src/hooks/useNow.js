import { useEffect, useState } from "react";

/** Vuelve a renderizar cada minuto para que las agendas pasen solas al historial. */
export default function useNow(ms = 60000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}