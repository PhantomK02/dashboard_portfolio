import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LiquidMetal } from '@paper-design/shaders-react';
import { cn } from './ui/Primitives';

export type CoreState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'refuting';

export const STATE_CONFIG: Record<
  CoreState,
  {
    tint: string;
    arcPrimary: string;
    arcSecondary: string;
    speed: number;
    ringSpeed: number;
    distortion: number;
    pulseAmp: number;
    labelEs: string;
    labelEn: string;
  }
> = {
  idle: {
    tint: '#48e5d4',
    arcPrimary: '#48e5d4',
    arcSecondary: '#8ca8ac',
    speed: 0.42,
    ringSpeed: 0.22,
    distortion: 0.28,
    pulseAmp: 0.35,
    labelEs: 'Núcleo TARS en espera',
    labelEn: 'TARS Core idle',
  },
  listening: {
    tint: '#48e5d4',
    arcPrimary: '#5ee3a1',
    arcSecondary: '#48e5d4',
    speed: 0.82,
    ringSpeed: 0.45,
    distortion: 0.36,
    pulseAmp: 0.85,
    labelEs: 'Escuchando petición',
    labelEn: 'Listening to prompt',
  },
  thinking: {
    tint: '#48e5d4',
    arcPrimary: '#48e5d4',
    arcSecondary: '#b4f5ee',
    speed: 1.05,
    ringSpeed: 0.72,
    distortion: 0.42,
    pulseAmp: 0.65,
    labelEs: 'Orquestando CASE',
    labelEn: 'Orchestrating CASE',
  },
  refuting: {
    tint: '#f5b14c',
    arcPrimary: '#f5b14c',
    arcSecondary: '#48e5d4',
    speed: 1.18,
    ringSpeed: 0.88,
    distortion: 0.48,
    pulseAmp: 0.92,
    labelEs: 'Auditoría cruzada Gemini',
    labelEn: 'Cross-model audit by Gemini',
  },
  speaking: {
    tint: '#b4f5ee',
    arcPrimary: '#48e5d4',
    arcSecondary: '#5ee3a1',
    speed: 0.78,
    ringSpeed: 0.4,
    distortion: 0.33,
    pulseAmp: 0.75,
    labelEs: 'Entregando resultado',
    labelEn: 'Delivering result',
  },
};

function createCirclePoints(radius: number, startAngle: number, endAngle: number, segments = 96) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startAngle + (endAngle - startAngle) * t;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function makeDotTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(220, 255, 250, 1)');
    g.addColorStop(0.35, 'rgba(72, 229, 212, 0.85)');
    g.addColorStop(1, 'rgba(72, 229, 212, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function ArcLine({
  radius,
  start,
  end,
  color,
  opacity = 0.9,
}: {
  radius: number;
  start: number;
  end: number;
  color: string;
  opacity?: number;
}) {
  const geometry = useMemo(() => createCirclePoints(radius, start, end, 72), [radius, start, end]);
  const lineObj = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Line(geometry, mat);
  }, [geometry, color, opacity]);

  return <primitive object={lineObj} />;
}

export function CoreRig({
  state,
  pointerRef,
}: {
  state: CoreState;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const ringInnerRef = useRef<THREE.Group>(null);
  const ringMidRef = useRef<THREE.Group>(null);
  const ringOuterRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const ticksGeomRef = useRef<THREE.BufferGeometry>(null);

  const cfg = STATE_CONFIG[state];
  const dotTex = useMemo(() => makeDotTexture(), []);

  // 1. Halo Particle Cloud (annular 3D shell around center sphere)
  const particlePositions = useMemo(() => {
    const count = 340;
    const arr = new Float32Array(count * 3);
    // Deterministic pseudo-random so every render is clean
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const r = 1.06 + Math.pow(rand(), 0.85) * 0.48;
      const z = (rand() - 0.5) * 0.42;
      arr[i * 3] = Math.cos(angle) * r;
      arr[i * 3 + 1] = Math.sin(angle) * r;
      arr[i * 3 + 2] = z;
    }
    return arr;
  }, []);

  // 2. Concentric subtle guide tracks (memoized Line objects so state changes never leak GPU materials)
  const baseTrackLines = useMemo(
    () =>
      [1.66, 1.98, 2.3].map((r) => {
        const geom = createCirclePoints(r, 0, Math.PI * 2, 128);
        const mat = new THREE.LineBasicMaterial({
          color: '#b4f5ee',
          transparent: true,
          opacity: 0.13,
        });
        return new THREE.Line(geom, mat);
      }),
    []
  );

  // 3. Outer 96 radial ticks (animated wave in upper-left quadrant matching real TARS HUD)
  const tickCount = 96;
  const initialTicks = useMemo(() => {
    const arr = new Float32Array(tickCount * 6);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const r0 = 2.54;
      const r1 = 2.62;
      arr[i * 6] = Math.cos(a) * r0;
      arr[i * 6 + 1] = Math.sin(a) * r0;
      arr[i * 6 + 2] = 0;
      arr[i * 6 + 3] = Math.cos(a) * r1;
      arr[i * 6 + 4] = Math.sin(a) * r1;
      arr[i * 6 + 5] = 0;
    }
    return arr;
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const rs = cfg.ringSpeed;

    if (rootRef.current) {
      const targetY = pointerRef.current.x * 0.24 + Math.sin(t * 0.35) * 0.05;
      const targetX = -pointerRef.current.y * 0.24 + Math.cos(t * 0.28) * 0.04;
      rootRef.current.rotation.y += (targetY - rootRef.current.rotation.y) * Math.min(1, delta * 5);
      rootRef.current.rotation.x += (targetX - rootRef.current.rotation.x) * Math.min(1, delta * 5);
    }

    if (ringInnerRef.current) ringInnerRef.current.rotation.z += delta * rs * 0.95;
    if (ringMidRef.current) ringMidRef.current.rotation.z -= delta * rs * 0.68;
    if (ringOuterRef.current) ringOuterRef.current.rotation.z += delta * rs * 0.42;

    if (particlesRef.current) {
      particlesRef.current.rotation.z -= delta * 0.09;
      particlesRef.current.rotation.y = Math.sin(t * 0.4) * 0.12;
    }

    // Animate radial dial ticks (upper-left spectrum envelope + live voice modulation)
    if (ticksGeomRef.current) {
      const posAttr = ticksGeomRef.current.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2;
        // Upper-left quadrant peak around 2.35 rad (135 deg)
        const dist = Math.atan2(Math.sin(a - 2.32), Math.cos(a - 2.32));
        const envelope = Math.exp(-(dist * dist) / 0.34);
        const wave =
          0.5 +
          0.5 * Math.sin(t * (2.6 + cfg.pulseAmp * 2.4) + i * 0.42) *
            Math.cos(t * 1.4 - i * 0.15);
        const len = 0.055 + envelope * (0.18 + cfg.pulseAmp * 0.16 * wave) + (i % 8 === 0 ? 0.045 : 0);
        const r0 = 2.52;
        const r1 = r0 + len;
        arr[i * 6] = Math.cos(a) * r0;
        arr[i * 6 + 1] = Math.sin(a) * r0;
        arr[i * 6 + 3] = Math.cos(a) * r1;
        arr[i * 6 + 4] = Math.sin(a) * r1;
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Particle Halo */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          map={dotTex}
          color={cfg.arcPrimary}
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Faint concentric guide tracks */}
      {baseTrackLines.map((lineObj, idx) => (
        <primitive key={idx} object={lineObj} />
      ))}

      {/* Inner active arcs */}
      <group ref={ringInnerRef}>
        <ArcLine radius={1.66} start={0.35} end={1.65} color={cfg.arcPrimary} opacity={0.95} />
        <ArcLine radius={1.66} start={2.95} end={4.25} color={cfg.arcPrimary} opacity={0.82} />
        <ArcLine radius={1.76} start={4.85} end={5.75} color={cfg.arcSecondary} opacity={0.55} />
      </group>

      {/* Mid counter-rotating arcs */}
      <group ref={ringMidRef}>
        <ArcLine radius={1.98} start={0.8} end={2.15} color={cfg.arcPrimary} opacity={0.9} />
        <ArcLine radius={1.98} start={3.65} end={4.85} color={cfg.arcSecondary} opacity={0.75} />
        <ArcLine radius={2.08} start={2.45} end={2.65} color={cfg.arcPrimary} opacity={0.95} />
        <ArcLine radius={2.08} start={5.55} end={5.75} color={cfg.arcPrimary} opacity={0.95} />
      </group>

      {/* Outer arcs + pill markers */}
      <group ref={ringOuterRef}>
        <ArcLine radius={2.3} start={1.75} end={2.02} color={cfg.arcPrimary} opacity={0.95} />
        <ArcLine radius={2.3} start={3.05} end={3.22} color={cfg.arcPrimary} opacity={0.88} />
        <ArcLine radius={2.3} start={4.42} end={4.65} color={cfg.arcPrimary} opacity={0.92} />
        <ArcLine radius={2.3} start={5.72} end={5.96} color={cfg.arcSecondary} opacity={0.85} />
        <ArcLine radius={2.3} start={0.42} end={0.62} color={cfg.arcPrimary} opacity={0.88} />
      </group>

      {/* 96 Radial Telemetry Ticks */}
      <lineSegments>
        <bufferGeometry ref={ticksGeomRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[initialTicks, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color={cfg.arcPrimary}
          transparent
          opacity={0.58}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
    </group>
  );
}

export class ShaderSafeBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function TarsCore3D({
  state = 'idle',
  lang = 'es',
  size = 'hero',
  showBadge = true,
  className,
}: {
  state?: CoreState;
  lang?: 'es' | 'en';
  size?: 'hero' | 'stage' | 'compact';
  showBadge?: boolean;
  className?: string;
}) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const cfg = STATE_CONFIG[state];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
  };

  const sphereScaleClass =
    size === 'hero'
      ? 'w-[31%] h-[31%]'
      : size === 'stage'
      ? 'w-[31%] h-[31%]'
      : 'w-[32%] h-[32%]';

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        'relative flex aspect-square select-none items-center justify-center',
        size === 'hero' && 'w-full max-w-[490px]',
        size === 'stage' && 'w-full max-w-[390px]',
        size === 'compact' && 'w-full max-w-[260px]',
        className
      )}
    >
      {/* Layer 1: Authentic @react-three/fiber 3D rings, particles & radial ticks */}
      <div className="absolute inset-0">
        <ShaderSafeBoundary fallback={<div className="h-full w-full rounded-full border border-[var(--line)]" />}>
          <Canvas
            camera={{ position: [0, 0, 6.4], fov: 45 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <CoreRig state={state} pointerRef={pointerRef} />
          </Canvas>
        </ShaderSafeBoundary>
      </div>

      {/* Layer 2: Authentic @paper-design/shaders-react LiquidMetal Chrome Sphere Overlay */}
      <div
        className={cn(
          'pointer-events-none relative z-10 overflow-hidden rounded-full border border-[rgba(180,235,235,0.2)]',
          sphereScaleClass
        )}
      >
        <ShaderSafeBoundary
          fallback={
            <div
              className="h-full w-full rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 38% 35%, #eaf4f5 0%, #48e5d4 35%, #06252c 80%, #03070d 100%)',
              }}
            />
          }
        >
          <LiquidMetal
            style={{ width: '100%', height: '100%' }}
            shape="circle"
            scale={1.38}
            colorBack="#031319"
            colorTint={cfg.tint}
            repetition={2.35}
            softness={0.36}
            shiftRed={0.36}
            shiftBlue={-0.42}
            distortion={cfg.distortion}
            contour={0.72}
            angle={38}
            speed={cfg.speed}
          />
        </ShaderSafeBoundary>

        {/* Subtle volumetric core specular bloom & spherical rim vignette matching real TARS HUD */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 52% 52%, rgba(234,244,245,0.42) 0%, rgba(72,229,212,0.16) 28%, rgba(3,7,13,0.12) 64%, rgba(3,7,13,0.72) 100%)',
          }}
        />
      </div>

      {/* Clean state caption without pill or glowing dot */}
      {showBadge && (
        <div className="pointer-events-none absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 font-mono text-[11px] tracking-[0.12em] whitespace-nowrap text-[var(--dim)] uppercase">
          {lang === 'es' ? cfg.labelEs : cfg.labelEn}
        </div>
      )}
    </div>
  );
}
