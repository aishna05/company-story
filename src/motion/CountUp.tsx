import { useEffect, useState } from "react";
import { prefersReducedMotion, useSeen } from "./useSeen";

const durationMs = 1300;

/** Replaces the number inside "₹11.25 crore", keeping its unit and decimals. */
function textAt(text: string, progress: number): string {
  return text.replace(/\d[\d,]*(\.\d+)?/, (match, decimals?: string) => {
    const digits = decimals ? decimals.length - 1 : 0;
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number(match.replaceAll(",", "")) * progress);
  });
}

/** Counts up to an already formatted amount. Text without a number is static. */
export function CountUp({ text }: { text: string }) {
  const { ref, seen } = useSeen<HTMLSpanElement>();
  const [progress, setProgress] = useState(() =>
    prefersReducedMotion() ? 1 : 0,
  );

  useEffect(() => {
    if (!seen || prefersReducedMotion()) return;
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = Math.min(1, (now - start) / durationMs);
      setProgress(1 - (1 - elapsed) ** 4);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen]);

  return (
    <span ref={ref}>
      <span aria-hidden="true" className="tabular-nums print:hidden">
        {progress >= 1 ? text : textAt(text, progress)}
      </span>
      <span className="sr-only print:not-sr-only">{text}</span>
    </span>
  );
}
