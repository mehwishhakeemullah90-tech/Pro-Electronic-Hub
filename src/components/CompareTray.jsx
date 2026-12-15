import { useLocation } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { ButtonLink } from "./Button";

// Floating bar that appears once at least one product is added to compare.
export default function CompareTray() {
  const { ids, clear } = useCompare();
  const { pathname } = useLocation();
  const visible = ids.length > 0 && pathname !== "/compare";
  return (
    <div
      role="status"
      aria-hidden={!visible}
      className={`fixed bottom-3 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full bg-brand-900 py-2 pl-3.5 pr-2 text-[13px] text-white shadow-lift transition duration-300 sm:bottom-[18px] sm:gap-3.5 sm:py-2.5 sm:pl-5 sm:pr-2.5 sm:text-sm ${
        visible ? "visible translate-y-0 opacity-100" : "invisible translate-y-[140%] opacity-0"
      }`}
    >
      <span>
        <strong>{ids.length}</strong> selected to compare
      </span>
      <button type="button" onClick={clear} tabIndex={visible ? 0 : -1} className="hidden cursor-pointer text-[13px] text-[#9CC3FF] hover:text-white sm:inline">
        Clear
      </button>
      <ButtonLink to="/compare" variant="white" size="sm" tabIndex={visible ? 0 : -1}>
        Compare now
      </ButtonLink>
    </div>
  );
}
