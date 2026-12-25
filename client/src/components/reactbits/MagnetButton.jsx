import { useCallback, useRef } from 'react';
import { usePrefersReducedMotion } from '../three/webglUtils.js';

export default function MagnetButton({
  children,
  strength = 0.22,
  className = '',
}) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  const onMove = useCallback(
    (e) => {
      if (reduced || !ref.current) return;
      if (window.matchMedia?.('(pointer: coarse)').matches) return;
      const rect = ref.current.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      ref.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    },
    [reduced, strength]
  );

  const onLeave = useCallback(() => {
    if (!ref.current) return;
    ref.current.style.transform = 'translate3d(0px, 0px, 0px)';
  }, []);

  return (
    <span
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`inline-flex transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </span>
  );
}
