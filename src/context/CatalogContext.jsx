import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loadCatalog } from "../lib/api";
import { setCatalog } from "../lib/catalog";

// status: "loading" | "ready" | "error". source: "api" | "fallback" once ready.
const CatalogContext = createContext({ status: "loading", source: null, load: () => {} });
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

// The public pages call load() (see Layout), so the admin panel never downloads the public catalogue.
export function CatalogProvider({ children }) {
  const [state, setState] = useState({ status: "loading", source: null });

  const load = useCallback(() => {
    loadOnce().then(
      ({ source }) => setState((s) => (s.status === "ready" ? s : { status: "ready", source })),
      (err) => {
        console.error("Could not load the product list", err);
        loading = null; // allow another try
        setState({ status: "error", source: null });
      },
    );
  }, []);

  return <CatalogContext.Provider value={{ ...state, load }}>{children}</CatalogContext.Provider>;
}

// Starts loading the catalogue when a public page is shown.
export function useLoadCatalog() {
  const { load } = useCatalog();
  useEffect(() => load(), [load]);
}
