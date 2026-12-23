import React from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/ui.css";
import "./styles/music.css";
import "./styles/agenda.css";
import "./styles/responsive.css";
import "./styles/nav.css";
import "./styles/brand.css";
import "./styles/header.css";
import "./styles/lyrics.css";
import "./styles/motion.css";
import "./styles/print.css";
import "./styles/typography.css";
import "./styles/palettes.css";
import "./styles/stats.css";
import "./styles/songview.css";
import "./styles/cover.css"; // portadas de categoría
import "./styles/efectos.css"; // pulsación, filtros y tarjetas
import "./styles/inicio.css"; // filtros de Inicio y botón "Nueva agenda"
import "./styles/notify.css"; // SIEMPRE al final, después de palettes.css
import "./styles/navidad.css"; // nieve de temporada
import App from "./App";
import Nieve from "./components/navidad/Nieve";
import { applyStoredTheme, applyStoredPalette } from "./hooks/useTheme";
import { applyStoredTypography } from "./lib/typography";
import { applyStoredNavLabels } from "./hooks/useNavLabels";
import { captureInstallPrompt } from "./hooks/useInstall";

applyStoredTheme();
applyStoredPalette();
applyStoredTypography();
applyStoredNavLabels();
captureInstallPrompt();
// En iPhone, sin este oyente el efecto de pulsación (:active) no se ve
document.addEventListener("touchstart", () => {}, { passive: true });

// Enrutador de datos: permite avisar antes de salir de una pantalla con cambios sin guardar.
// Una sola ruta comodín; las rutas de la app siguen en AppRoutes.jsx como siempre.
const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <>
        <App />
        <Nieve />
      </>
    ),
  },
]);

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
