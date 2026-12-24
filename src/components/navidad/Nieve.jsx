import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Reyes from "./Reyes";

/** En los cantos (ver, crear, editar y tono en la agenda) no hay nada de nieve. */
const SIN_NIEVE = /\/canto(\/|$)/;

/** Los copos caen en las demás pantallas; en estas las tarjetas no acumulan nieve (Ajustes y Panel). */
const SOLO_COPOS = /^\/(ajustes|admin\/estadisticas)/;

/**
 * Temporada navideña: del 1 de diciembre al Bautismo del Señor (incluido).
 * Se calcula cada año, así que se activa y se apaga sola.
 */
export function esNavidad(hoy = new Date()) {
  if (hoy.getMonth() === 11) return true;
  if (hoy.getMonth() !== 0) return false;
  // Epifanía: el domingo entre el 2 y el 8 de enero
  const y = hoy.getFullYear();
  let epifania = 2;
  while (new Date(y, 0, epifania).getDay() !== 0) epifania++;
  // Bautismo: el domingo siguiente, o el lunes si la Epifanía cae 7 u 8
  const bautismo = epifania + (epifania >= 7 ? 1 : 7);
  return hoy.getDate() <= bautismo;
}

/** Para probar en otro mes: abre la app con ?nieve=1 */
const prueba = new URLSearchParams(window.location.search).has("nieve");

/** true en temporada (o con ?nieve=1). */
export const enNavidad = () => prueba || esNavidad();

/** Cambia el icono de la pestaña y el que toma el iPhone al instalar. */
function ponerIconos(navidad) {
  const base = import.meta.env.BASE_URL;
  document
    .querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')
    .forEach((link) => {
      link.dataset.normal ||= link.getAttribute("href");
      const especial =
        link.rel === "icon"
          ? "favicon-navidad-32.png"
          : "apple-touch-icon-navidad.png";
      link.setAttribute(
        "href",
        navidad ? base + especial : link.dataset.normal,
      );
    });
}

export default function Nieve() {
  const { pathname } = useLocation();
  const [temporada, setTemporada] = useState(() => prueba || esNavidad());
  const ref = useRef(null);
  const activa = temporada && !SIN_NIEVE.test(pathname);
  const acumulada = activa && !SOLO_COPOS.test(pathname);

  // Si la app queda abierta, revisa la fecha cada hora y al volver a ella
  useEffect(() => {
    const revisar = () => setTemporada(prueba || esNavidad());
    const id = setInterval(revisar, 3600000);
    document.addEventListener("visibilitychange", revisar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, []);

  useEffect(() => ponerIconos(temporada), [temporada]);

  // Nieve acumulada sobre las tarjetas (ver styles/navidad.css)
  useEffect(() => {
    document.documentElement.classList.toggle("nieve", acumulada);
    return () => document.documentElement.classList.remove("nieve");
  }, [acumulada]);

  // Copos cayendo
  useEffect(() => {
    const canvas = ref.current;
    if (!activa || !canvas) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    let w, h, frame, antes;
    const ajustar = () => {
      const d = window.devicePixelRatio || 1;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * d;
      canvas.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    ajustar();
    const copos = Array.from({ length: w < 700 ? 45 : 90 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.5,
      fase: Math.random() * 6.28,
    }));
    const dibujar = (t) => {
      const dt = Math.min((t - (antes ?? t)) / 1000, 0.05);
      antes = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,.95)";
      ctx.shadowColor = "rgba(70,120,180,.7)"; // se ve también en tema claro
      ctx.shadowBlur = 3;
      for (const c of copos) {
        c.y += (18 + c.r * 14) * dt;
        c.x += Math.sin(t / 1200 + c.fase) * 12 * dt;
        if (c.y > h + 5) {
          c.y = -5;
          c.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, 6.29);
        ctx.fill();
      }
      frame = requestAnimationFrame(dibujar);
    };
    frame = requestAnimationFrame(dibujar);
    window.addEventListener("resize", ajustar);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", ajustar);
    };
  }, [activa]);

  return activa ? (
    <>
      <canvas ref={ref} className="copos" aria-hidden="true" />
      {acumulada && <Reyes />}
    </>
  ) : null;
}