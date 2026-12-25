import { useCallback, useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../three/webglUtils.js';

export default function ClickSpark({ children, sparkColor = '#22d3ee' }) {
  const canvasRef = useRef(null);
  const sparksRef = useRef([]);
  const rafRef = useRef(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const active = [];
      for (const s of sparksRef.current) {
        const age = now - s.start;
        if (age > 420) continue;
        const p = age / 420;
        const dist = 6 + p * 34;
        const alpha = 1 - p;
        const x1 = s.x + Math.cos(s.angle) * dist;
        const y1 = s.y + Math.sin(s.angle) * dist;
        const x2 = s.x + Math.cos(s.angle) * (dist + 10 * (1 - p));
        const y2 = s.y + Math.sin(s.angle) * (dist + 10 * (1 - p));

        ctx.strokeStyle = sparkColor;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        active.push(s);
      }
      ctx.globalAlpha = 1;
      sparksRef.current = active;
      if (active.length > 0) {
        rafRef.current = requestAnimationFrame(draw);
      } else {
        rafRef.current = 0;
      }
    };

    const handlePointerDown = (e) => {
      const now = performance.now();
      for (let i = 0; i < 8; i++) {
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          angle: (Math.PI * 2 * i) / 8 + Math.random() * 0.3,
          start: now,
        });
      }
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointerDown);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reduced, sparkColor]);

  const setRef = useCallback((node) => {
    canvasRef.current = node;
  }, []);

  return (
    <>
      {!reduced ? (
        <canvas
          ref={setRef}
          className="pointer-events-none fixed inset-0 z-[90]"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </>
  );
}
