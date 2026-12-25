import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../three/webglUtils.js';

export default function CountUp({
  value,
  duration = 900,
  suffix = '',
  className = '',
}) {
  const numeric = Number(value);
  const isNumber = Number.isFinite(numeric);
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(isNumber ? (reduced ? numeric : 0) : value);
  const prevRef = useRef(0);

  useEffect(() => {
    if (!isNumber) {
      setDisplay(value);
      return;
    }
    if (reduced) {
      setDisplay(numeric);
      prevRef.current = numeric;
      return;
    }

    const startVal = prevRef.current;
    const delta = numeric - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + delta * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = numeric;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numeric, isNumber, duration, reduced, value]);

  return (
    <span className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
}
