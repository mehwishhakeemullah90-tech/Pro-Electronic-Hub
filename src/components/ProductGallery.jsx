import { useState } from "react";
import { useCanHover, useReducedMotion } from "../hooks/useMediaQuery";
import useSwipe from "../hooks/useSwipe";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import Lightbox, { arrowClass, PhotoSlides } from "./Lightbox";
import ProductImage from "./ProductImage";

// Product page photos: main photo with prev/next arrows, swipe, hover zoom and a
// fullscreen lightbox, plus clickable thumbnails. With no photos it shows "Photo coming soon".
export default function ProductGallery({ photos, name }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(null);
  const canHover = useCanHover();
  const reducedMotion = useReducedMotion();
  const canZoom = canHover && !reducedMotion;

  const total = photos.length;
  const many = total > 1;
  const prev = () => setActive((i) => (i - 1 + total) % total);
  const next = () => setActive((i) => (i + 1) % total);
  const swipe = useSwipe({ onLeft: many ? next : undefined, onRight: many ? prev : undefined });
  const alt = (i) => (many ? `${name} – official product photo ${i + 1} of ${total}` : `${name} – official product photo`);

  const frame = "relative aspect-square overflow-hidden rounded-[26px] border border-line bg-card-media";

  if (!total)
    return (
      <div className="max-w-[460px] lg:sticky lg:top-24 lg:max-w-none">
        <div className={frame}>
          <ProductImage src={null} alt={name} />
        </div>
      </div>
    );

  const trackZoom = (e) => {
    if (!canZoom || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const onKeyDown = (e) => {
    if (!many || open) return; // the lightbox handles its own keys (its events bubble here through the portal)
    if (e.key === "ArrowLeft") prev();
    else if (e.key === "ArrowRight") next();
  };

  return (
    <div className="max-w-[460px] lg:sticky lg:top-24 lg:max-w-none" onKeyDown={onKeyDown}>
      <div className={`${frame} touch-pan-y`} {...swipe.handlers}>
        <PhotoSlides photos={photos} active={active} alt={alt} zoom={zoom} />

        <button
          type="button"
          onClick={() => !swipe.wasSwipe() && setOpen(true)}
          onPointerMove={trackZoom}
          onPointerLeave={() => setZoom(null)}
          aria-label={many ? `Open photo ${active + 1} of ${total} full screen` : "Open photo full screen"}
          className="absolute inset-0 cursor-zoom-in rounded-[26px] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-600"
        />

        {many && (
          <>
            <button type="button" onClick={prev} aria-label="Previous photo" className={`${arrowClass} absolute left-3 top-1/2 -translate-y-1/2`}>
              <ChevronLeftIcon />
            </button>
            <button type="button" onClick={next} aria-label="Next photo" className={`${arrowClass} absolute right-3 top-1/2 -translate-y-1/2`}>
              <ChevronRightIcon />
            </button>
          </>
        )}
      </div>

      {many && (
        <>
          <p className="mt-2.5 text-center text-[13px] text-muted" aria-live="polite">
            Photo {active + 1} of {total}
          </p>
          <ul className="mt-2.5 grid grid-cols-4 gap-2.5 sm:gap-3" aria-label="Product photos">
            {photos.map((src, i) => (
              <li key={src}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Show photo ${i + 1} of ${total}`}
                  aria-current={i === active ? "true" : undefined}
                  className={`block aspect-square w-full cursor-pointer overflow-hidden rounded-[14px] border bg-card-media transition duration-200 hover:border-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
                    i === active ? "border-brand-600 ring-2 ring-brand-600/30" : "border-line"
                  }`}
                >
                  <ProductImage src={src} alt="" className="p-[10%]" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {open && <Lightbox photos={photos} index={active} onIndex={setActive} onClose={() => setOpen(false)} name={name} />}
    </div>
  );
}
