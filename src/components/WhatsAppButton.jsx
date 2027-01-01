import { useLocation } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { useWhatsApp } from "../context/WhatsAppContext";
import { WhatsAppIcon } from "./Icons";

// Floating button on every page. On phones it moves up when the compare bar is showing.
export default function WhatsAppButton() {
  const openChat = useWhatsApp();
  const { ids } = useCompare();
  const { pathname } = useLocation();
  const trayOpen = ids.length > 0 && pathname !== "/compare";
  return (
    <button
      type="button"
      onClick={() => openChat("floating")}
      aria-label="Chat with us on WhatsApp"
      className={`fixed right-4 z-[55] grid size-14 cursor-pointer place-items-center rounded-full bg-[#0F7A3E] text-white shadow-lift transition-all duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400/50 sm:bottom-6 sm:right-6 ${
        trayOpen ? "bottom-20" : "bottom-4"
      }`}
    >
      <WhatsAppIcon className="size-8" />
    </button>
  );
}
