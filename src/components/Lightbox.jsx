import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import useSwipe from "../hooks/useSwipe";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "./Icons";
import ProductImage from "./ProductImage";

// Stacked photos that fade (and slightly slide) between each other.
// With prefers-reduced-motion the .fade-only class leaves a plain fade.
export function PhotoSlides({ photos, active, alt, imgClassName = "p-[8%]", zoom = null }) {
  return photos.map((src, i) => {
    const offset = i === active ? "translate-x-0 opacity-100" : i < active ? "-translate-x-[6%] opacity-0" : "translate-x-[6%] opacity-0";
    return (
      <div
        key={src}
        aria-hidden={i === active ? undefined : "true"}
        className={`fade-only pointer-events-none absolute inset-0 transition-[opacity,transform] duration-400 ease-out ${offset}`}
      >
        <div
          className="fade-only size-full transition-transform duration-200 ease-out"
          style={i === active && zoom ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        >
          <ProductImage src={src} alt={i === active ? alt(i) : ""} className={imgClassName} eager={i === active} />
        </div>
      </div>
    );
  });
}

export const arrowClass =
  "grid size-10 cursor-pointer place-items-center rounded-full border border-line bg-white/90 text-brand-900 shadow-soft transition hover:bg-white hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

// Fullscreen photo viewer: arrows, ← → Esc keys, swipe, and a "2 / 4" counter.
export default function Lightbox({ photos, index, onIndex, onClose, name }) {
  const dialog = useRef(null);
  const closeBtn = useRef(null);
  const total = photos.length;
  const prev = () => onIndex((index - 1 + total) % total);
  const next = () => onIndex((index + 1) % total);
  const swipe = useSwipe({ onLeft: next, onRight: prev });

  // Latest handlers for the key listener, without re-binding it on every photo change.
  const keys = useRef({});
  keys.current = { prev, next, onClose };

  useEffect(() => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") keys.current.onClose();
      else if (e.key === "ArrowLeft" && total > 1) keys.current.prev();
      else if (e.key === "ArrowRight" && total > 1) keys.current.next();
      else if (e.key === "Tab") {
        // keep focus inside the dialog
        const items = [...dialog.current.querySelectorAll("button")];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [total]);

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} – photos`}
      className="fixed inset-0 z-[100] flex flex-col bg-brand-900/95 text-white"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <p className="text-[15px] font-semibold tabular-nums" aria-live="polite">
          <span className="sr-only">Photo </span>
          {index + 1} / {total}
        </p>
        <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close full screen photos" className={arrowClass}>
          <CloseIcon />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6 sm:px-16">
        <div
          {...swipe.handlers}
          className="relative aspect-square w-full max-w-[min(100%,calc(100dvh-110px))] touch-pan-y overflow-hidden rounded-[26px] bg-card-media"
        >
          <PhotoSlides photos={photos} active={index} alt={(i) => `${name} – official product photo ${i + 1} of ${total}`} imgClassName="p-[6%]" />
        </div>

        {total > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Previous photo" className={`${arrowClass} absolute left-2 top-1/2 -translate-y-1/2 sm:left-4`}>
              <ChevronLeftIcon />
            </button>
            <button type="button" onClick={next} aria-label="Next photo" className={`${arrowClass} absolute right-2 top-1/2 -translate-y-1/2 sm:right-4`}>
              <ChevronRightIcon />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
