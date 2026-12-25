import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { isSoftwareGl, supportsWebGL, usePrefersReducedMotion } from './webglUtils.js';
import { AiOrbFallback, WebGLErrorBoundary } from './SceneFallback.jsx';

const ORB_VERTEX = `
  uniform float uTime;
  uniform float uActivity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float wave = sin(position.x * 4.5 + uTime * (1.8 + uActivity * 2.5)) *
                 cos(position.y * 4.5 - uTime * (1.4 + uActivity * 2.0)) *
                 (0.045 + uActivity * 0.065);
    vec3 pos = position + normal * wave;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ORB_FRAGMENT = `
  uniform float uTime;
  uniform float uActivity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.2);
    float shimmer = 0.5 + 0.5 * sin(uTime * (2.0 + uActivity * 3.0) + ndv * 8.0);
    vec3 core = vec3(0.02, 0.35, 0.68);
    vec3 rim = mix(vec3(0.14, 0.86, 0.96), vec3(0.7, 0.95, 1.0), shimmer * 0.5 + uActivity * 0.35);
    vec3 col = mix(core, rim, fresnel * 0.9 + 0.25);
    gl_FragColor = vec4(col, 0.94);
  }
`;

function OrbMesh({ active, reduced }) {
  const outerRef = useRef();
  const ringRef = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uActivity: { value: 0 },
    }),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime;
    uniforms.uActivity.value = THREE.MathUtils.damp(
      uniforms.uActivity.value,
      active ? 1 : 0,
      4.5,
      dt
    );

    if (outerRef.current) {
      outerRef.current.rotation.y += dt * (active ? 1.4 : 0.45);
      outerRef.current.rotation.x += dt * (active ? 0.55 : 0.18);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= dt * (active ? 1.9 : 0.6);
    }
  });

  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.92, 36, 36]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={ORB_VERTEX}
          fragmentShader={ORB_FRAGMENT}
          transparent
        />
      </mesh>
      <mesh ref={outerRef} scale={1.12}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#67e8f9" wireframe transparent opacity={active ? 0.45 : 0.22} />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI * 0.38, 0.3, 0]}>
        <torusGeometry args={[1.32, 0.035, 8, 48]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={active ? 0.85 : 0.5} />
      </mesh>
    </group>
  );
}

export default function AiOrb3D({ size = 40, active = false, className = '' }) {
  const reduced = usePrefersReducedMotion();
  const webglOk = supportsWebGL();
  const software = isSoftwareGl();

  if (!webglOk) {
    return <AiOrbFallback size={size} active={active} />;
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <WebGLErrorBoundary fallback={<AiOrbFallback size={size} active={active} />}>
        <Canvas
          dpr={software ? 1 : [1, 2]}
          camera={{ position: [0, 0, 3.3], fov: 44 }}
          gl={{ alpha: true, antialias: !software, powerPreference: 'low-power' }}
        >
          <OrbMesh active={active} reduced={reduced} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
