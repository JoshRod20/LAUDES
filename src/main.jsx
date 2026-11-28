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
import "./styles/print.css";
import App from "./App";
import { applyStoredTheme } from "./hooks/useTheme";
import { captureInstallPrompt } from "./hooks/useInstall";

applyStoredTheme();
captureInstallPrompt();
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
