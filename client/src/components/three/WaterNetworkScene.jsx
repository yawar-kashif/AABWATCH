import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { KARACHI_AREAS, SEVERITY_COLORS } from '../../config/constants.js';
import { isSoftwareGl, supportsWebGL, useInViewport, usePrefersReducedMotion } from './webglUtils.js';
import { WebGLErrorBoundary } from './SceneFallback.jsx';

// Map real Karachi lat/lng coordinates to a balanced 3D smart-city plane
const LAT_MIN = 24.78;
const LAT_MAX = 25.02;
const LNG_MIN = 66.96;
const LNG_MAX = 67.22;

function toScenePos(lat, lng) {
  const nx = ((Number(lng) - LNG_MIN) / (LNG_MAX - LNG_MIN) - 0.5) * 6.4;
  const nz = (0.5 - (Number(lat) - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 4.8;
  return [
    THREE.MathUtils.clamp(nx, -3.2, 3.2),
    0,
    THREE.MathUtils.clamp(nz, -2.4, 2.4),
  ];
}

function StudioEnv() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    pmrem.dispose();
    return () => {
      target.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);
  return null;
}

function NetworkPulse({ curve, speed, phase, color }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const u = (state.clock.elapsedTime * speed + phase) % 1;
    curve.getPointAt(u, ref.current.position);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.045, 10, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function SmartCityGrid({ incidents, reduced }) {
  const groupRef = useRef();
  const { pointer } = useThree();

  // Group real incidents by Karachi neighborhood hubs
  const nodes = useMemo(() => {
    const counts = new Map();
    for (const area of KARACHI_AREAS) {
      counts.set(area.name, {
        name: area.name,
        lat: area.lat,
        lng: area.lng,
        count: 0,
        critical: 0,
        topSeverity: 'Low',
      });
    }

    const sevRank = { Low: 1, Medium: 2, High: 3, Critical: 4 };
    for (const inc of incidents || []) {
      const key = inc.area;
      const existing = counts.get(key) || {
        name: key || 'Karachi Hub',
        lat: inc.latitude || 24.8607,
        lng: inc.longitude || 67.0011,
        count: 0,
        critical: 0,
        topSeverity: 'Low',
      };
      existing.count += 1;
      if (inc.severity === 'Critical' && inc.status !== 'Resolved' && inc.status !== 'Rejected') {
        existing.critical += 1;
      }
      if ((sevRank[inc.severity] || 1) > (sevRank[existing.topSeverity] || 1)) {
        existing.topSeverity = inc.severity;
      }
      counts.set(existing.name, existing);
    }

    return Array.from(counts.values())
      .filter((n) => Number.isFinite(Number(n.lat)) && Number.isFinite(Number(n.lng)))
      .slice(0, 12)
      .map((n) => {
        const [x, , z] = toScenePos(n.lat, n.lng);
        const height = Math.max(0.28, Math.min(1.65, 0.28 + n.count * 0.24));
        const color =
          n.critical > 0
            ? SEVERITY_COLORS.Critical
            : n.count > 0
            ? SEVERITY_COLORS[n.topSeverity] || '#22d3ee'
            : '#0ea5e9';
        return { ...n, x, z, height, color };
      });
  }, [incidents]);

  // Build glowing arched distribution links between neighboring hubs
  const connections = useMemo(() => {
    const curves = [];
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const next = nodes[(i + 1) % nodes.length];
      if (!next || a.name === next.name) continue;
      const start = new THREE.Vector3(a.x, 0.08, a.z);
      const end = new THREE.Vector3(next.x, 0.08, next.z);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.y = 0.55 + Math.min(0.85, start.distanceTo(end) * 0.22);
      curves.push({
        curve: new THREE.QuadraticBezierCurve3(start, mid, end),
        color: a.critical > 0 || next.critical > 0 ? '#38bdf8' : '#0891b2',
        speed: 0.18 + (i % 3) * 0.06,
        phase: (i * 0.19) % 1,
      });
    }
    // Cross-city backbone arcs from first 3 busiest nodes
    const sorted = [...nodes].sort((a, b) => b.count - a.count).slice(0, 3);
    if (sorted.length >= 2) {
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        const start = new THREE.Vector3(a.x, a.height * 0.9, a.z);
        const end = new THREE.Vector3(b.x, b.height * 0.9, b.z);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        mid.y = Math.max(a.height, b.height) + 0.9;
        curves.push({
          curve: new THREE.QuadraticBezierCurve3(start, mid, end),
          color: '#67e8f9',
          speed: 0.24,
          phase: i * 0.45,
        });
      }
    }
    return curves;
  }, [nodes]);

  const tubeGeometries = useMemo(
    () =>
      connections.map((c) => new THREE.TubeGeometry(c.curve, 28, 0.012, 6, false)),
    [connections]
  );

  useEffect(() => {
    return () => {
      tubeGeometries.forEach((g) => g.dispose());
    };
  }, [tubeGeometries]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = reduced ? 0 : state.clock.elapsedTime;
    const targetY = -0.35 + pointer.x * 0.24 + (reduced ? 0 : Math.sin(t * 0.22) * 0.16);
    const targetX = 0.08 - pointer.y * 0.08;
    groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetY, 2.5, dt);
    groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetX, 2.5, dt);
  });

  return (
    <group ref={groupRef} position={[0, -0.45, 0]}>
      {/* Base Karachi coastal grid platform */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <planeGeometry args={[8.4, 6.4]} />
        <meshStandardMaterial
          color="#061326"
          metalness={0.55}
          roughness={0.48}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      <gridHelper args={[8.4, 24, '#0ea5e9', '#102947']} position={[0, -0.02, 0]} />

      {/* Grounded area column markers sized by real incident count */}
      {nodes.map((node) => (
        <group key={node.name} position={[node.x, 0, node.z]}>
          {/* Base pad */}
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 0.04, 20]} />
            <meshStandardMaterial
              color="#0b203a"
              emissive={node.color}
              emissiveIntensity={0.22}
              metalness={0.75}
              roughness={0.35}
            />
          </mesh>
          {/* Vertical water-intelligence spire */}
          <mesh position={[0, node.height / 2, 0]}>
            <cylinderGeometry args={[0.045, 0.075, node.height, 14]} />
            <meshPhysicalMaterial
              color={node.color}
              emissive={node.color}
              emissiveIntensity={node.count > 0 ? 0.6 : 0.2}
              roughness={0.22}
              metalness={0.3}
              transparent
              opacity={node.count > 0 ? 0.92 : 0.45}
            />
          </mesh>
          {/* Beacon cap */}
          <mesh position={[0, node.height + 0.05, 0]}>
            <sphereGeometry args={[node.count > 0 ? 0.085 : 0.055, 16, 16]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive={node.color}
              emissiveIntensity={node.count > 0 ? 1.1 : 0.35}
              roughness={0.1}
              metalness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Curved distribution arcs & traveling pulses */}
      {connections.map((conn, idx) => (
        <group key={idx}>
          <mesh geometry={tubeGeometries[idx]}>
            <meshBasicMaterial color={conn.color} transparent opacity={0.42} />
          </mesh>
          {!reduced ? (
            <NetworkPulse
              curve={conn.curve}
              speed={conn.speed}
              phase={conn.phase}
              color="#a5f3fc"
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}

export default function WaterNetworkScene({ incidents = [], className = 'h-[360px]' }) {
  const containerRef = useRef(null);
  const inView = useInViewport(containerRef);
  const reduced = usePrefersReducedMotion();
  const webglOk = supportsWebGL();
  const software = isSoftwareGl();

  const fallback = (
    <div className={`w-full ${className} rounded-2xl aab-surface flex items-center justify-center p-6 text-center`}>
      <p className="text-sm text-slate-400">
        Interactive 3D Karachi Water Network visualization requires WebGL. Use the Live Incident Map below for full geographic exploration.
      </p>
    </div>
  );

  if (!webglOk) return fallback;

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className} rounded-2xl overflow-hidden border border-slate-400/[0.14] bg-[#040a16]`}
    >
      <WebGLErrorBoundary fallback={fallback}>
        {inView ? (
          <Canvas
            dpr={software ? 1 : [1, 1.75]}
            camera={{ position: [0, 3.8, 6.2], fov: 40 }}
            gl={{
              antialias: !software,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
          >
            <color attach="background" args={['#040a16']} />
            <fog attach="fog" args={['#040a16', 7, 16]} />
            <StudioEnv />
            <hemisphereLight args={['#bae6fd', '#082f49', 0.8]} />
            <directionalLight position={[5, 8, 5]} intensity={1.8} color="#fff7ed" />
            <pointLight position={[-4, 3, -3]} intensity={1.5} color="#06b6d4" />
            <SmartCityGrid incidents={incidents} reduced={reduced} />
          </Canvas>
        ) : (
          <div className="w-full h-full bg-[#040a16]" />
        )}
      </WebGLErrorBoundary>
    </div>
  );
}
