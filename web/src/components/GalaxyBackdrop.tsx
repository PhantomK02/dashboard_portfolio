import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { MotionValue } from 'motion/react';

/**
 * Procedural spiral galaxy built only from gradients and noise. Its bulge sits
 * behind the CASE core, so the arms look like they orbit it. `dive` (0..1)
 * zooms the camera into the bulge until the frame is filled with its light.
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
  uniform float uDive;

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

  mat2 rot(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  float stars(vec2 uv, float scale, float threshold) {
    vec2 g = uv * scale;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = hash(id);
    vec2 offset = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
    float d = length(f - offset * 0.6);
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.6 + h * 2.0) + h * 40.0);
    return step(threshold, h) * smoothstep(0.09, 0.0, d) * twinkle;
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 screen = (vUv - 0.5) * vec2(aspect, 1.0);

    float dive = clamp(uDive, 0.0, 1.0);
    float zoom = mix(1.0, 0.08, dive * dive);
    vec2 p = screen * zoom;

    // Tilt the disc a little so it reads as a galaxy seen at an angle.
    p = rot(-0.38) * p;
    p.y *= 1.55;

    float r = length(p);
    float a = atan(p.y, p.x);
    float t = uTime * 0.035;

    // Two logarithmic spiral arms.
    float spiral = a + 2.35 * log(r + 0.035) - t;
    float arms = pow(0.5 + 0.5 * cos(2.0 * spiral), 2.6);

    // Dust and gas, swirled with the arms.
    vec2 q = rot(1.9 * log(r + 0.06) - t) * p * 3.2;
    float dust = fbm(q + vec2(0.0, t * 2.0));
    float lanes = smoothstep(0.35, 0.75, fbm(q * 1.9 + 4.0));

    float disc = smoothstep(1.25, 0.12, r);
    float density = arms * disc * (0.45 + 0.85 * dust) * (1.0 - 0.45 * lanes);

    float bulge = exp(-r * r * 26.0);
    float halo = exp(-r * 4.2);

    vec3 deep = vec3(0.012, 0.028, 0.05);
    vec3 blue = vec3(0.07, 0.2, 0.42);
    vec3 teal = vec3(0.28, 0.9, 0.83);
    vec3 cyan = vec3(0.71, 0.96, 0.93);

    vec3 col = deep;
    col += mix(blue, teal, smoothstep(0.1, 0.75, density + 0.25 * (1.0 - r))) * density * 1.15;
    col += teal * halo * 0.16;
    col += cyan * bulge * (0.85 + 1.6 * dive);

    // Background stars with a little parallax; arm stars rotate with the disc.
    col += vec3(0.85, 0.95, 1.0) * stars(screen * (1.0 + dive * 2.0) + 3.0, 90.0, 0.975) * 0.75;
    col += cyan * stars(q * 0.6, 60.0, 0.94) * disc * 0.9;

    // While diving, the bulge light floods the frame.
    col = mix(col, cyan * 0.55 + teal * 0.25, smoothstep(0.55, 1.0, dive) * 0.6);

    float vignette = smoothstep(1.25, 0.25, length(screen));
    col *= mix(0.55, 1.0, vignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function GalaxyPlane({ dive }: { dive: MotionValue<number> }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { size } = useThree();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uDive: { value: 0 },
    }),
    []
  );

  useFrame((state) => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uRes.value.set(size.width, size.height);
    mat.uniforms.uDive.value = dive.get();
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

export function GalaxyBackdrop({ dive, className }: { dive: MotionValue<number>; className?: string }) {
  return (
    <div className={className} aria-hidden>
      <Canvas dpr={[1, 1.5]} gl={{ antialias: false, alpha: false }} style={{ background: '#03070d' }}>
        <GalaxyPlane dive={dive} />
      </Canvas>
    </div>
  );
}
