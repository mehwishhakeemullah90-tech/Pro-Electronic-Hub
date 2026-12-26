import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { COMPARE_MAX, getProduct } from "../lib/catalog";
import { useCatalog } from "./CatalogContext";

const KEY = "peh-compare";
const CompareContext = createContext(null);

// The saved list is checked against the catalogue once it has loaded (see below).
function readStored() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY)) || [];
    return ids.filter((id) => typeof id === "string").slice(0, COMPARE_MAX);
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [ids, setIds] = useState(readStored);
  const { status } = useCatalog();

  // Drop saved products that no longer exist, once the product list is known.
  useEffect(() => {
    if (status === "ready") setIds((cur) => (cur.every((id) => getProduct(id)) ? cur : cur.filter((id) => getProduct(id))));
  }, [status]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      /* storage unavailable (private mode) – compare still works for this visit */
    }
  }, [ids]);

  const toggle = useCallback((id) => {
    setIds((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      const next = [...cur, id];
      return next.length > COMPARE_MAX ? next.slice(-COMPARE_MAX) : next;
    });
  }, []);

  const replace = useCallback((next) => {
    setIds([...new Set(next.filter((id) => getProduct(id)))].slice(0, COMPARE_MAX));
  }, []);

  const value = useMemo(
    () => ({ ids, toggle, replace, clear: () => setIds([]), has: (id) => ids.includes(id) }),
    [ids, toggle, replace],
  );
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used inside <CompareProvider>");
  return ctx;
}
