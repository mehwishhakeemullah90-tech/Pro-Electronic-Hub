import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { CatalogProvider } from "./context/CatalogContext";
import { CompareProvider } from "./context/CompareContext";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <CatalogProvider>
        <CompareProvider>
          <App />
        </CompareProvider>
      </CatalogProvider>
    </BrowserRouter>
  </StrictMode>,
);
