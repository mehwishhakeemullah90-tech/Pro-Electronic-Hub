import { createContext, useCallback, useContext, useEffect, useRef } from "react";

// Warns before leaving a page with unsaved changes: on reload/close (browser dialog)
// and on the admin's own links and buttons (confirmLeave).
const UnsavedContext = createContext(null);

export function UnsavedProvider({ children }) {
  const dirty = useRef(false);
  const confirmLeave = useCallback(() => !dirty.current || window.confirm("You have unsaved changes. Leave this page and lose them?"), []);
  const setDirty = useCallback((value) => (dirty.current = value), []);
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);
  return <UnsavedContext.Provider value={{ confirmLeave, setDirty }}>{children}</UnsavedContext.Provider>;
}

export const useConfirmLeave = () => useContext(UnsavedContext).confirmLeave;

// Call with true while the page has unsaved changes.
export function useUnsavedChanges(isDirty) {
  const { setDirty } = useContext(UnsavedContext);
  useEffect(() => {
    setDirty(isDirty);
    return () => setDirty(false);
  }, [isDirty, setDirty]);
}
