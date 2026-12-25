import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { isSoftwareGl, supportsWebGL, useInViewport, usePrefersReducedMotion } from './webglUtils.js';
import { WebGLErrorBoundary } from './SceneFallback.jsx';

function CrisisBars3D({ areaRows, cityScore, reduced }) {
  const groupRef = useRef();

  const bars = useMemo(() => {
    const items = (areaRows || []).slice(0, 7);
    const total = Math.max(items.length, 1);
    const spacing = 0.72;
    const startX = -((total - 1) * spacing) / 2;

    return items.map((row, idx) => {
      const score = Number(row.crisisScore) || 0;
      const height = Math.max(0.22, (score / 100) * 2.15);
      const color =
        score >= 70 ? '#ef4444' : score >= 45 ? '#f97316' : score >= 25 ? '#eab308' : '#06b6d4';
      return {
        key: row.area || idx,
        x: startX + idx * spacing,
        height,
        color,
      };
    });
  }, [areaRows]);

  useFrame((state, delta) => {
    if (!groupRef.current || reduced) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      Math.sin(t * 0.35) * 0.28 + state.pointer.x * 0.22,
      2.4,
      dt
    );
  });

  const ringColor = cityScore >= 70 ? '#ef4444' : cityScore >= 45 ? '#f59e0b' : '#22d3ee';

  return (
    <group ref={groupRef} position={[0, -0.75, 0]}>
      <gridHelper args={[6.4, 16, '#0ea5e9', '#122947']} position={[0, 0, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.35, 2.42, 64]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      {bars.map((bar) => (
        <group key={bar.key} position={[bar.x, 0, 0]}>
          <mesh position={[0, bar.height / 2, 0]}>
            <boxGeometry args={[0.42, bar.height, 0.42]} />
            <meshStandardMaterial
              color={bar.color}
              emissive={bar.color}
              emissiveIntensity={0.42}
              roughness={0.28}
              metalness={0.45}
            />
          </mesh>
          <mesh position={[0, bar.height + 0.04, 0]}>
            <boxGeometry args={[0.44, 0.04, 0.44]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function AnalyticsOrbStrip({ areaRows = [], cityScore = 0, className = 'h-[240px]' }) {
  const containerRef = useRef(null);
  const inView = useInViewport(containerRef);
  const reduced = usePrefersReducedMotion();
  const webglOk = supportsWebGL();
  const software = isSoftwareGl();

  if (!webglOk || areaRows.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className} rounded-2xl overflow-hidden border border-slate-400/[0.14] bg-[#040a16]`}
    >
      <WebGLErrorBoundary fallback={null}>
        {inView ? (
          <Canvas
            dpr={software ? 1 : [1, 1.75]}
            camera={{ position: [0, 1.9, 5.2], fov: 40 }}
            gl={{ antialias: !software, powerPreference: 'low-power' }}
          >
            <color attach="background" args={['#040a16']} />
            <fog attach="fog" args={['#040a16', 6.5, 13]} />
            <hemisphereLight args={['#bae6fd', '#082f49', 0.9]} />
            <directionalLight position={[4, 6, 4]} intensity={1.7} color="#ffffff" />
            <pointLight position={[-3, 2, 3]} intensity={1.2} color="#06b6d4" />
            <CrisisBars3D areaRows={areaRows} cityScore={cityScore} reduced={reduced} />
          </Canvas>
        ) : null}
      </WebGLErrorBoundary>
    </div>
  );
}
