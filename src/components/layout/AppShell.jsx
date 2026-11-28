import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import BottomNav, { tabIndexOf } from "./BottomNav";
import { useData } from "../../context/DataContext";

/**
 * Estructura de la app: el menú (flotante abajo en el celular, a la izquierda en la computadora)
 * y el contenido. Cada cambio de pantalla entra con una animación; entre pestañas del menú
 * la pantalla llega desde el lado hacia el que está la pestaña (solo en el celular).
 * Los estilos de pantalla ancha están en styles/responsive.css y los del menú en styles/nav.css.
 */
export default function AppShell() {
  const { error } = useData();
  const { pathname } = useLocation();

  // Dirección de la animación según la pestaña de la que se viene (se calcula al cambiar de ruta)
  const [st, setSt] = useState({
    path: pathname,
    last: tabIndexOf(pathname),
    dir: "up",
  });
  if (st.path !== pathname) {
    const i = tabIndexOf(pathname);
    setSt({
      path: pathname,
      last: i >= 0 ? i : st.last,
      dir:
        i < 0 || st.last < 0 || i === st.last
          ? "up"
          : i > st.last
            ? "next"
            : "prev",
    });
  }

  // Al pasar de una pestaña a otra, la pantalla nueva empieza arriba
  useEffect(() => {
    if (
      tabIndexOf(pathname) >= 0 &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <div key={st.path} className={`page page-${st.dir}`}>
        <Outlet />
      </div>
      {error && (
        <div className="empty" role="alert">
          No se pudieron cargar los datos. Revisa tu conexión.
        </div>
      )}
      <BottomNav />
    </div>
  );
}
