import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { MotionValue } from 'motion/react';

/**
 * The universe behind the portfolio opening, drawn in one fragment shader:
 * three depths of stars, the Milky Way crossing the sky with its dust lanes and
 * a warm core, a gas giant rising from the lower right, a ringed planet and a
 * moon. Nearer layers move more with the pointer and the scroll.
 */

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uPointer;
  uniform float uScroll;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  // Counter-clockwise rotation by a.
  mat2 R(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, s, -s, c);
  }

  // One layer of stars on a jittered grid; density is the share of lit cells.
  vec3 stars(vec2 uv, float scale, float density, float size, float seed) {
    vec2 g = uv * scale;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = hash(id + seed);
    if (h < 1.0 - density) return vec3(0.0);
    vec2 off = (vec2(hash(id + seed + 3.1), hash(id + seed + 7.7)) - 0.5) * 0.7;
    float d = length(f - off);
    float b = hash(id + seed + 11.3);
    float tw = 0.72 + 0.28 * sin(uTime * (0.4 + b * 2.2) + h * 60.0);
    float core = smoothstep(size, 0.0, d);
    float halo = exp(-d * d / (size * size * 7.0)) * 0.3;
    vec3 tint = b > 0.82 ? vec3(1.0, 0.88, 0.72) : (b > 0.6 ? vec3(0.72, 0.96, 0.93) : vec3(0.82, 0.88, 1.0));
    return tint * (core + halo) * tw * (0.35 + 0.65 * b);
  }

  // A lit sphere: rgb colour and coverage in a.
  vec4 planet(vec2 p, vec2 c, float r, vec3 colA, vec3 colB, float bandFreq, float seed, vec3 atm, vec3 L, float spin) {
    vec2 q = (p - c) / r;
    float l = length(q);
    float px = 1.5 / (r * uRes.y);
    float cover = 1.0 - smoothstep(1.0 - px, 1.0 + px, l);
    vec3 col = vec3(0.0);
    if (l < 1.0 + px) {
      float z = sqrt(max(0.0, 1.0 - l * l));
      vec3 n = vec3(q, z);
      float diff = max(dot(n, L), 0.0);
      float lon = asin(clamp(q.x / max(sqrt(1.0 - q.y * q.y), 1e-3), -1.0, 1.0)) + uTime * spin;
      float warp = fbm(vec2(lon * 1.6, q.y * bandFreq * 0.5) + seed);
      float stripes = 0.5 + 0.5 * sin(q.y * bandFreq * 3.1 + warp * 5.0);
      float storms = smoothstep(0.62, 0.8, fbm(vec2(lon * 3.0, q.y * 6.0) + seed * 2.0));
      vec3 surf = mix(colA, colB, stripes);
      surf = mix(surf, colB * 1.25, storms * 0.35);
      col = surf * (0.025 + 1.05 * pow(diff, 0.85));
      float rim = pow(1.0 - z, 2.6);
      col += atm * rim * (0.12 + 0.9 * diff);
    }
    return vec4(col, cover);
  }

  // Thin outer glow of a planet's atmosphere, brighter on the lit side.
  vec3 atmosphere(vec2 p, vec2 c, float r, vec3 atm, vec3 L) {
    vec2 q = (p - c) / r;
    float l = length(q);
    if (l < 1.0) return vec3(0.0);
    float lit = max(dot(normalize(q), normalize(L.xy)), 0.0);
    return atm * exp(-(l - 1.0) * 18.0) * (0.08 + 0.55 * lit);
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    float wide = clamp(aspect / 1.6, 0.0, 1.0);

    vec2 drift = uPointer * 0.018;
    float lift = uScroll * 0.22;

    // Deep space, with a faint large-scale nebula.
    vec3 col = vec3(0.010, 0.020, 0.036);
    float neb = fbm(p * 1.4 + vec2(2.0, uTime * 0.003));
    col += vec3(0.02, 0.07, 0.10) * smoothstep(0.45, 0.9, neb) * 0.9;

    // Far stars: barely move.
    vec2 pFar = p + drift * 0.25 + vec2(0.0, lift * 0.15);
    col += stars(pFar, 190.0, 0.16, 0.22, 1.0) * 0.34;

    // The Milky Way: a band across the sky, rotated so the band runs along x.
    vec2 pMid = p + drift * 0.5 + vec2(0.0, lift * 0.35);
    vec2 mw = R(0.35) * (pMid - vec2(0.0, mix(0.08, 0.22, wide)));
    float s = mw.x;
    float d = mw.y + 0.05 * sin(s * 1.7) + (fbm(vec2(s * 1.1, 3.0)) - 0.5) * 0.16;
    float w = 0.13 + 0.07 * fbm(vec2(s * 0.9, 7.0));
    float band = exp(-(d * d) / (w * w));
    float cloud = fbm(vec2(s * 2.1, d * 5.5) + vec2(uTime * 0.004, 0.0));
    float fine = fbm(vec2(s * 7.5, d * 16.0) + 11.0);
    float lanes = smoothstep(0.48, 0.78, fbm(vec2(s * 3.2, d * 10.0) + 5.0)) * exp(-(d * d) / (w * w * 0.3));
    float glow = band * (0.3 + 0.95 * cloud) * (0.55 + 0.65 * fine) * (1.0 - 0.8 * lanes);
    float bc = mix(0.05, 0.12, wide);
    float bulge = exp(-((s - bc) * (s - bc)) / 0.06 - (d * d) / 0.035) * (1.0 - 0.6 * lanes);
    vec3 mwCol = mix(vec3(0.09, 0.2, 0.33), vec3(0.62, 0.9, 0.9), smoothstep(0.35, 0.85, cloud));
    col += mwCol * glow * 0.5;
    col += vec3(1.0, 0.84, 0.62) * bulge * 0.3;
    col += stars(pMid, 260.0, 0.32, 0.24, 5.0) * band * (0.35 + 0.45 * cloud) * (1.0 - 0.7 * lanes);
    col += stars(pMid, 85.0, 0.08, 0.13, 9.0) * 0.8;

    // Near, bright stars.
    vec2 pNear = p + drift * 0.9 + vec2(0.0, lift * 0.6);
    col += stars(pNear, 28.0, 0.07, 0.06, 21.0) * 1.3;

    // Planets, nearest of all. Light comes from the galactic core, upper left.
    vec3 L = normalize(vec3(-0.62, 0.5, 0.6));
    vec2 pPl = p + drift * 1.6 + vec2(0.0, lift * 1.1);

    // Gas giant rising from the lower right.
    vec2 gC = vec2(mix(0.13, aspect * 0.5 * 0.74, wide), mix(-0.56, -0.6, wide));
    float gR = mix(0.2, 0.36, wide);
    col += atmosphere(pPl, gC, gR, vec3(0.28, 0.9, 0.83), L);
    vec4 giant = planet(pPl, gC, gR, vec3(0.03, 0.12, 0.17), vec3(0.2, 0.55, 0.58), 7.0, 3.0, vec3(0.3, 0.92, 0.85), L, 0.004);
    col = mix(col, giant.rgb, giant.a);

    // Its moon.
    vec2 mC = gC + vec2(-gR * 1.6, gR * 0.45);
    float mR = gR * 0.07;
    vec4 moon = planet(pPl, mC, mR, vec3(0.32, 0.34, 0.36), vec3(0.55, 0.57, 0.58), 2.0, 8.0, vec3(0.4), L, 0.0);
    col = mix(col, moon.rgb, moon.a);

    // Ringed planet, upper right: back half of the rings, planet, front half.
    // On narrow screens it sits small in the top corner, clear of the text.
    vec2 rC = vec2(aspect * 0.5 * mix(0.6, 0.62, wide), mix(0.455, 0.31, wide));
    float rR = mix(0.012, 0.05, wide);
    vec2 rq = R(-0.42) * ((pPl - rC) / rR);
    vec2 re = vec2(rq.x, rq.y / 0.3);
    float rr = length(re);
    float ringMask = smoothstep(1.42, 1.5, rr) * (1.0 - smoothstep(2.25, 2.35, rr));
    ringMask *= 0.5 + 0.5 * smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(rr * 38.0)) * (1.0 - smoothstep(1.85, 1.9, rr) * smoothstep(1.97, 1.92, rr));
    vec3 ringCol = mix(vec3(0.55, 0.45, 0.32), vec3(0.95, 0.85, 0.66), smoothstep(1.5, 2.3, rr)) * 0.75;
    float ringLit = 0.45 + 0.55 * max(dot(normalize(vec3(rq, 0.4)), L), 0.0);
    if (rq.y > 0.0) col = mix(col, ringCol * ringLit, ringMask * 0.75);
    col += atmosphere(pPl, rC, rR, vec3(0.96, 0.7, 0.35), L) * 0.7;
    vec4 ringed = planet(pPl, rC, rR, vec3(0.3, 0.2, 0.1), vec3(0.85, 0.66, 0.4), 5.0, 13.0, vec3(0.96, 0.72, 0.4), L, 0.01);
    col = mix(col, ringed.rgb, ringed.a);
    if (rq.y <= 0.0) col = mix(col, ringCol * ringLit, ringMask * 0.8);

    // Gentle tone curve and vignette.
    col = 1.0 - exp(-col * 1.35);
    float vig = smoothstep(1.3, 0.3, length(p * vec2(0.8, 1.0)));
    col *= mix(0.6, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function CosmosPlane({
  pointerRef,
  scroll,
  still,
}: {
  pointerRef: RefObject<{ x: number; y: number }>;
  scroll?: MotionValue<number>;
  still: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const eased = useRef({ x: 0, y: 0 });
  const { size } = useThree();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 40 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
    }),
    []
  );

  useFrame((state, dt) => {
    const mat = matRef.current;
    if (!mat) return;
    const target = pointerRef.current ?? { x: 0, y: 0 };
    const k = 1 - Math.exp(-2.5 * Math.min(dt, 0.1));
    eased.current.x += (target.x - eased.current.x) * k;
    eased.current.y += (target.y - eased.current.y) * k;
    mat.uniforms.uTime.value = still ? 40 : 40 + state.clock.elapsedTime;
    mat.uniforms.uRes.value.set(size.width, size.height);
    mat.uniforms.uPointer.value.set(eased.current.x, -eased.current.y);
    mat.uniforms.uScroll.value = scroll?.get() ?? 0;
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export function CosmosBackdrop({
  pointerRef,
  scroll,
  className,
}: {
  pointerRef: RefObject<{ x: number; y: number }>;
  scroll?: MotionValue<number>;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(false);

  useEffect(() => {
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.5]}
        frameloop={visible ? (still ? 'demand' : 'always') : 'never'}
        gl={{ antialias: false, alpha: false }}
        style={{ background: '#03070d' }}
      >
        <CosmosPlane pointerRef={pointerRef} scroll={scroll} still={still} />
      </Canvas>
    </div>
  );
}
