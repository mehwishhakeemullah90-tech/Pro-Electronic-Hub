import { useRef } from "react";

// Horizontal swipe detection for touch screens.
// Spread `handlers` on the element; `wasSwipe()` tells a click handler to ignore
// the click the browser fires right after a swipe.
export default function useSwipe({ onLeft, onRight, threshold = 40 }) {
  const start = useRef(null);
  const swipedAt = useRef(0);

  const handlers = {
    onTouchStart(e) {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd(e) {
      if (!start.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.current.x;
      const dy = t.clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      swipedAt.current = Date.now();
      if (dx < 0) onLeft?.();
      else onRight?.();
    },
    onTouchCancel() {
      start.current = null;
    },
  };

  // A click arriving within 400 ms of a swipe belongs to that swipe.
  const wasSwipe = () => Date.now() - swipedAt.current < 400;

  return { handlers, wasSwipe };
}
