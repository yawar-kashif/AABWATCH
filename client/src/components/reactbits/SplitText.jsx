import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { usePrefersReducedMotion } from '../three/webglUtils.js';

gsap.registerPlugin(useGSAP);

export default function SplitText({
  text,
  className = '',
  delay = 0,
  stagger = 0.045,
  as: Tag = 'span',
}) {
  const containerRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const words = String(text || '').split(' ');

  useGSAP(
    () => {
      if (reduced || !containerRef.current) return;
      const targets = containerRef.current.querySelectorAll('.aab-split-word');
      gsap.fromTo(
        targets,
        { y: 26, opacity: 0, rotateX: -28 },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.75,
          stagger,
          delay,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );
    },
    { scope: containerRef, dependencies: [reduced, text] }
  );

  return (
    <Tag ref={containerRef} className={`inline-block [perspective:700px] ${className}`}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-top mr-[0.26em] last:mr-0">
          <span className="aab-split-word inline-block will-change-transform">
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}
