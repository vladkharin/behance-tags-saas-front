import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { ThemeProvider } from "./context/ThemeContext.tsx";
import "./i18n";
import { startNetworkMonitoring } from "./services/networkMetrics";
import { analyticsInternal } from "./services/acquisition";
import { readLocalStorage } from "./utils/browserStorage";

import { retireLegacyKeys } from "./services/anonymousCounts";

retireLegacyKeys();
startNetworkMonitoring(() => analyticsInternal() || readLocalStorage("isAdmin") === "true");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
