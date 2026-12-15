import { useRef } from "react";
import { matchPath, NavLink, useLocation } from "react-router-dom";
import Brand from "../ui/Brand";
import { useAuth } from "../../context/AuthContext";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

/** Iconos del menú (mismo trazo que el resto de la app, se ven igual en todos los sistemas). */
const ICONS = {
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v9h12v-9" />
      <path d="M10 19v-5h4v5" />
    </>
  ),
  songs: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  stats: (
    <>
      <path d="M5 19.5V11M12 19.5V5M19 19.5v-6.5" />
      <path d="M3.5 19.5h17" />
    </>
  ),
  settings: (
    <>
      <path d="M5 8h9M18 8h1M5 16h1M10 16h9" />
      <circle cx="16" cy="8" r="2" />
      <circle cx="8" cy="16" r="2" />
    </>
  ),
};

const TABS = [
  ["/", "home", "Inicio"],
  ["/cancionero", "songs", "Cancionero"],
  ["/calendario", "calendar", "Calendario"],
  ["/admin/estadisticas", "stats", "Panel", true], // solo coordinador
  ["/ajustes", "settings", "Ajustes"], // Ajustes siempre va al final
];

/** Posición de la pestaña a la que pertenece una ruta (-1 si no es de ninguna, p. ej. un canto). */
export const tabIndexOf = (pathname, tabs = TABS) =>
  tabs.findIndex(([to]) => matchPath({ path: to, end: to === "/" }, pathname));

/**
 * Menú principal: barra flotante con indicador deslizante en el celular;
 * barra lateral en tablet grande y computadora (el indicador solo se ve en el celular).
 */
export default function BottomNav() {
  const { pathname } = useLocation();
  const { isAdmin } = useAuth();
  const tabs = TABS.filter(([, , , adminOnly]) => !adminOnly || isAdmin);
  const idx = tabIndexOf(pathname, tabs); // posición entre las pestañas que se ven
  const last = useRef(0); // el indicador se queda en la última pestaña y se desvanece fuera de ellas
  if (idx >= 0) last.current = idx;

  return (
    <nav id="nav" aria-label="Menú principal">
      <span className="brand" role="img" aria-label="LAUDES">
        <Brand size={44} />
      </span>
      <div style={{ "--i": last.current, "--n": tabs.length }}>
        <span
          className={`nav-pill${idx < 0 ? " off" : ""}`}
          aria-hidden="true"
        />
        {tabs.map(([to, icon, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => (isActive ? "on" : "")}
            title={label} // ayuda al pasar el cursor cuando el texto está oculto
          >
            <span className="ic" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" {...P}>
                {ICONS[icon]}
              </svg>
            </span>
            <span className="lb">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
