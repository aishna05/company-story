import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./useSeen";

/**
 * Sets --drawn (0 to 1) on an element: how much of its height the reader has
 * scrolled past. The line keeps its furthest point when scrolling back up.
 */
export function useDrawnLine<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!active || !element || prefersReducedMotion()) return;
    let frame = 0;
    let furthest = 0;

    const draw = () => {
      frame = 0;
      const { top, height } = element.getBoundingClientRect();
      if (height === 0) return;
      furthest = Math.max(furthest, window.innerHeight * 0.85 - top);
      element.style.setProperty(
        "--drawn",
        String(Math.min(1, furthest / height)),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [active]);

  return ref;
}
