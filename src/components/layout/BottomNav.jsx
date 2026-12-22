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

/**
 * Iconos del menú con volumen. Las clases las usa nav.css:
 * "f" = cara que se rellena, "cut" = detalle que se recorta sobre el relleno.
 */
const ICONS = {
  home: (
    <>
      <path className="f" d="M4 11l8-7 8 7v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.500z" />
      <path className="cut" d="M10 19.5V15a2 2 0 0 1 4 0v4.500" />
    </>
  ),
  songs: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle className="f" cx="6.5" cy="18" r="2.8" />
      <circle className="f" cx="16.5" cy="16" r="2.8" />
    </>
  ),
  calendar: (
    <>
      <rect className="f" x="4" y="5.5" width="16" height="14.5" rx="3.5" />
      <path d="M8.5 3.5v4M15.5 3.5v4" />
      <path className="cut" d="M7 10.5h10M8.5 15h.01M12 15h.01M15.5 15h.01" />
    </>
  ),
  stats: (
    <>
      <rect className="f" x="3.5" y="11" width="4" height="9" rx="1.5" />
      <rect className="f" x="10" y="4" width="4" height="16" rx="1.5" />
      <rect className="f" x="16.5" y="13.5" width="4" height="6.5" rx="1.5" />
    </>
  ),
  settings: (
    <>
      <path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
      <circle className="f" cx="16" cy="8" r="2.8" />
      <circle className="f" cx="8" cy="16" r="2.8" />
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
      {/* Degradado compartido por los iconos activos */}
      <svg className="nav-defs" width="0" height="0" aria-hidden="true">
        <linearGradient id="nav3d" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" style={{ stopColor: "var(--nav-g1)" }} />
          <stop offset="1" style={{ stopColor: "var(--nav-g2)" }} />
        </linearGradient>
      </svg>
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