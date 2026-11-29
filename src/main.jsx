import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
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
import "./styles/notify.css"; // SIEMPRE al final, después de palettes.css
import App from "./App";
import { applyStoredTheme, applyStoredPalette } from "./hooks/useTheme";
import { applyStoredTypography } from "./lib/typography";
import { captureInstallPrompt } from "./hooks/useInstall";

applyStoredTheme();
applyStoredPalette();
applyStoredTypography();
captureInstallPrompt();
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
