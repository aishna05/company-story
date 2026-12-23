import { useEffect, useRef, useState } from "react";

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Reports when the reader first reaches an element. It never goes back to
 * false, so each animation plays once. Without motion or observer support the
 * element counts as seen straight away, so content is never left hidden.
 */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(
    () => prefersReducedMotion() || !("IntersectionObserver" in window),
  );

  useEffect(() => {
    const element = ref.current;
    if (seen || !element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSeen(true);
      },
      // The tall top margin counts everything above the screen as reached, so
      // jumping down the page never leaves earlier content hidden.
      { rootMargin: "1000000px 0px -15% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen]);

  return { ref, seen };
}
