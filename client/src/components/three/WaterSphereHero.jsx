import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isSoftwareGl, supportsWebGL, useInViewport, usePrefersReducedMotion } from './webglUtils.js';
import { WaterSphereFallback, WebGLErrorBoundary } from './SceneFallback.jsx';

// Module-level reusable math helpers (zero GC in render loop)
const _targetRot = new THREE.Euler();

const LIQUID_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uAmp;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying float vNoise;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec3(0.13, -0.17, 0.21);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float t = uTime * 0.42;
    vec3 samplePos = position * 1.35 + vec3(t * 0.65, -t * 0.45, t * 0.35);
    float n1 = fbm(samplePos);
    float n2 = fbm(samplePos * 1.8 - vec3(t * 0.4, t * 0.5, 0.0));
    float ripple = sin(position.x * 3.8 + uPointer.x * 2.5 + uTime * 1.1) *
                   cos(position.y * 3.4 - uPointer.y * 2.5 + uTime * 0.85) * 0.035;
    float disp = ((n1 * 0.65 + n2 * 0.35) - 0.48) * uAmp + ripple;

    vNoise = n1;
    vec3 newPos = position + normal * disp;
    vec4 worldPos = modelMatrix * vec4(newPos, 1.0);
    vec4 mvPos = viewMatrix * worldPos;
    vWorldPos = worldPos.xyz;
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LIQUID_FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  varying float vNoise;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.8);
    float sharpRim = pow(1.0 - ndv, 5.2);

    vec3 L1 = normalize(vec3(3.5, 4.2, 5.0));
    vec3 L2 = normalize(vec3(-4.0, -2.5, 3.0));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 96.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 42.0);

    // Caustic band shimmer inside the liquid surface
    float caustic = smoothstep(0.42, 0.78, sin(vNoise * 12.0 + uTime * 1.1) * 0.5 + 0.5);

    vec3 deepOcean = vec3(0.015, 0.085, 0.21);
    vec3 midAqua = vec3(0.02, 0.48, 0.72);
    vec3 electricCyan = vec3(0.14, 0.86, 0.96);
    vec3 iceWhite = vec3(0.86, 0.97, 1.0);

    vec3 col = mix(deepOcean, midAqua, vNoise * 0.85 + ndv * 0.15);
    col = mix(col, electricCyan, fresnel * 0.9 + caustic * 0.18);
    col += iceWhite * (spec1 * 1.35 + sharpRim * 0.6);
    col += vec3(0.2, 0.78, 0.95) * (spec2 * 0.45);

    float alpha = mix(0.68, 0.96, fresnel * 0.8 + spec1 * 0.2);
    gl_FragColor = vec4(col, alpha);
  }
`;

const CORE_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORE_FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float waves = sin(vUv.y * 18.0 - uTime * 2.2) * cos(vUv.x * 12.0 + uTime * 1.4);
    float glow = smoothstep(0.0, 1.0, ndv) * (0.7 + waves * 0.3);
    vec3 c1 = vec3(0.0, 0.35, 0.75);
    vec3 c2 = vec3(0.18, 0.9, 1.0);
    vec3 col = mix(c1, c2, glow);
    gl_FragColor = vec4(col * 1.15, 0.85 * glow);
  }
`;

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();
    return () => {
      envTarget.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);
  return null;
}

function LiquidWaterSculpture({ reduced, software }) {
  const groupRef = useRef();
  const outerRingRef = useRef();
  const innerRingRef = useRef();
  const particlesRef = useRef();
  const dropletsRef = useRef();
  const { pointer } = useThree();

  const liquidUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.24 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  const coreUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  // Subtle floating water particle field (pre-allocated Float32Array)
  const particleGeo = useMemo(() => {
    const count = software ? 70 : 130;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.0 + Math.random() * 2.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [software]);

  const dropletPositions = useMemo(() => {
    return [
      { pos: [1.95, 0.72, 0.35], scale: 0.13 },
      { pos: [-1.85, -0.58, 0.52], scale: 0.1 },
      { pos: [0.65, -1.78, 0.75], scale: 0.085 },
      { pos: [-1.15, 1.48, -0.45], scale: 0.11 },
      { pos: [1.55, -0.95, -0.65], scale: 0.075 },
    ];
  }, []);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = reduced ? 0 : state.clock.elapsedTime;

    liquidUniforms.uTime.value = t;
    coreUniforms.uTime.value = t;
    liquidUniforms.uPointer.value.lerp(pointer, 0.06);

    if (groupRef.current) {
      _targetRot.set(pointer.y * 0.28, pointer.x * 0.38 + t * 0.14, 0);
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        _targetRot.x,
        3.2,
        dt
      );
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        _targetRot.y,
        2.8,
        dt
      );
      groupRef.current.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.12;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.18;
      outerRingRef.current.rotation.x = Math.PI * 0.37 + Math.sin(t * 0.4) * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.25;
      innerRingRef.current.rotation.y = t * 0.12;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y = -t * 0.06;
      particlesRef.current.rotation.x = Math.sin(t * 0.2) * 0.05;
    }
    if (dropletsRef.current) {
      dropletsRef.current.rotation.y = t * 0.22;
    }
  });

  return (
    <group>
      <group ref={groupRef}>
        {/* Primary Silhouette: Inner radiant caustic core */}
        <mesh scale={0.78}>
          <sphereGeometry args={[1, 32, 32]} />
          <shaderMaterial
            uniforms={coreUniforms}
            vertexShader={CORE_VERTEX_SHADER}
            fragmentShader={CORE_FRAGMENT_SHADER}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Subtle geometric telemetry core cage */}
        <mesh scale={0.96} rotation={[0.4, 0.3, 0]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.45}
            wireframe
            transparent
            opacity={0.22}
            roughness={0.3}
            metalness={0.8}
          />
        </mesh>

        {/* Hero Liquid-Glass Water Sphere */}
        <mesh renderOrder={2}>
          <sphereGeometry args={[1.38, software ? 48 : 72, software ? 48 : 72]} />
          <shaderMaterial
            uniforms={liquidUniforms}
            vertexShader={LIQUID_VERTEX_SHADER}
            fragmentShader={LIQUID_FRAGMENT_SHADER}
            transparent
            depthWrite={false}
          />
        </mesh>

        {/* Secondary Read: Precision Orbital Hydro-Telemetry Rings */}
        <mesh ref={outerRingRef} rotation={[Math.PI * 0.37, 0.2, 0]}>
          <torusGeometry args={[2.02, 0.016, 12, 96]} />
          <meshStandardMaterial
            color="#7dd3fc"
            emissive="#06b6d4"
            emissiveIntensity={0.75}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>

        <mesh ref={innerRingRef} rotation={[-Math.PI * 0.28, 0.55, 0]}>
          <torusGeometry args={[1.76, 0.01, 10, 84]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#0891b2"
            emissiveIntensity={0.5}
            metalness={0.85}
            roughness={0.25}
            transparent
            opacity={0.7}
          />
        </mesh>

        {/* Accent Detail: Orbiting Water Droplets */}
        <group ref={dropletsRef}>
          {dropletPositions.map((drop, i) => (
            <mesh key={i} position={drop.pos} scale={drop.scale}>
              <sphereGeometry args={[1, 20, 20]} />
              <meshPhysicalMaterial
                color="#bae6fd"
                emissive="#06b6d4"
                emissiveIntensity={0.55}
                roughness={0.08}
                metalness={0.1}
                clearcoat={1}
                clearcoatRoughness={0.05}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Ambient Aqua Particle Field */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          color="#67e8f9"
          size={0.045}
          transparent
          opacity={0.62}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

export default function WaterSphereHero({ className = '' }) {
  const containerRef = useRef(null);
  const inView = useInViewport(containerRef);
  const reduced = usePrefersReducedMotion();
  const webglOk = supportsWebGL();
  const software = isSoftwareGl();

  if (!webglOk) {
    return (
      <div ref={containerRef} className={`w-full h-full ${className}`}>
        <WaterSphereFallback />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <WebGLErrorBoundary fallback={<WaterSphereFallback />}>
        {inView ? (
          <Canvas
            dpr={software ? 1 : [1, 2]}
            camera={{ position: [0, 0, 5.2], fov: 44 }}
            gl={{
              antialias: !software,
              alpha: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.15,
            }}
          >
            <StudioEnvironment />
            <hemisphereLight args={['#bae6fd', '#082f49', 0.9]} />
            <directionalLight position={[5, 5, 6]} intensity={2.2} color="#fff7ed" />
            <pointLight position={[-4, -3, 3]} intensity={1.8} color="#06b6d4" />
            <pointLight position={[0, 4, -3]} intensity={1.2} color="#38bdf8" />
            <LiquidWaterSculpture reduced={reduced} software={software} />
          </Canvas>
        ) : (
          <WaterSphereFallback />
        )}
      </WebGLErrorBoundary>
    </div>
  );
}
