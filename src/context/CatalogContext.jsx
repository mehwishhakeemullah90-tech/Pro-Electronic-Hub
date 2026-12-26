import { createContext, useContext, useEffect, useState } from "react";
import { loadCatalog } from "../lib/api";
import { setCatalog } from "../lib/catalog";

// status: "loading" | "ready" | "error". source: "api" | "fallback" once ready.
const CatalogContext = createContext({ status: "loading", source: null });
export const useCatalog = () => useContext(CatalogContext);

// Load once per visit, even if React mounts the provider twice (StrictMode in development).
let loading = null;
function loadOnce() {
  loading ??= loadCatalog().then((result) => {
    setCatalog(result.data);
    document.documentElement.dataset.catalog = result.source; // shows where the data came from, for checks
    return result;
  });
  return loading;
}

export function CatalogProvider({ children }) {
  const [state, setState] = useState({ status: "loading", source: null });

  useEffect(() => {
    let active = true;
    loadOnce().then(
      ({ source }) => active && setState({ status: "ready", source }),
      (err) => {
        console.error("Could not load the product list", err);
        loading = null; // allow another try
        if (active) setState({ status: "error", source: null });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return <CatalogContext.Provider value={state}>{children}</CatalogContext.Provider>;
}
