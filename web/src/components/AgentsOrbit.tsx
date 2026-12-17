import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { motion } from 'motion/react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_AGENTS, CATEGORY_LABELS, type CaseAgentInfo, type Lang } from '../data/caseContent';
import { ShaderSafeBoundary } from './TarsCore3D';

const N = CASE_AGENTS.length;

/* ---------------------------------------------------------------------------
 * The nine agents orbit slowly on a circle. Hovering one (or focusing it with
 * the keyboard) brings the circle to a stop; clicking it flies that core to the
 * middle of the circle and opens its card beside it (below it on phones).
 * Nothing here is driven by the scroll: everything eases over time.
 * ------------------------------------------------------------------------- */

const STEP_ANGLE = (Math.PI * 2) / N;
const SPIN = 0.07; // radians per second
const CENTRE_CORE = 0.27; // radius of the open agent, as a share of the circle's

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent easing of `cur` towards `target`. */
const approach = (cur: number, target: number, rate: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-rate * dt));

function rng(seed: number) {
  let s = (seed * 7919) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ---------------------------------------------------------------------------
 * A cheap chrome sphere: a disc whose fragment shader rebuilds the normal and
 * reflects two moving bands of the agent's colour. One draw call per agent.
 * ------------------------------------------------------------------------- */

const SPHERE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SPHERE_FRAG = /* glsl */ `
  uniform vec3 uTint;
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
    vec3 rd = reflect(vec3(0.0, 0.0, -1.0), n);
    // A wavy horizon: bright tinted sky above, dark ground below, a thin bright line between.
    float h = rd.y * 0.8 + 0.25 * sin(rd.x * 2.2 + uTime * 0.6 + uSeed) + 0.08;
    vec3 dark = vec3(0.012, 0.045, 0.065);
    vec3 sky = mix(uTint * 0.8, vec3(0.86, 0.95, 0.97), smoothstep(0.3, 0.9, h));
    vec3 col = mix(dark, sky, smoothstep(-0.02, 0.3, h));
    col += mix(uTint, vec3(1.0), 0.5) * (1.0 - smoothstep(0.0, 0.07, abs(h))) * 0.7;
    col = mix(col, uTint * 0.35, (1.0 - smoothstep(-0.9, -0.3, h)) * 0.6);
    float spec = pow(max(0.0, dot(n, normalize(vec3(-0.45, 0.55, 0.75)))), 28.0);
    col += vec3(0.92, 0.97, 0.98) * spec;
    float fres = pow(1.0 - n.z, 2.2);
    col = mix(col, uTint * 0.55 + 0.25, fres * 0.45);
    col *= 0.6 + 0.4 * n.z;
    float edge = 1.0 - smoothstep(0.965, 1.0, r);
    gl_FragColor = vec4(col, uOpacity * edge);
  }
`;

interface MiniCore {
  root: THREE.Group;
  spinA: THREE.Group;
  spinB: THREE.Group;
  ticks: THREE.Group;
  lineMats: THREE.LineBasicMaterial[];
  sphereMat: THREE.ShaderMaterial;
  speeds: [number, number, number];
}

function circleGeometry(radius: number, start: number, end: number, segments: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = start + ((end - start) * i) / segments;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

/** Rings, arcs and ticks drawn from the agent's seed, in a unit radius. */
function buildMiniCore(agent: CaseAgentInfo): MiniCore {
  const r = rng(agent.seed);
  const tint = new THREE.Color(agent.color);
  const pale = new THREE.Color('#b4f5ee');
  const root = new THREE.Group();
  const spinA = new THREE.Group();
  const spinB = new THREE.Group();
  const ticks = new THREE.Group();
  root.add(spinA, spinB, ticks);
  const lineMats: THREE.LineBasicMaterial[] = [];

  const material = (color: THREE.Color, opacity: number) => {
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: false });
    m.userData.base = opacity;
    lineMats.push(m);
    return m;
  };

  // Faint guide tracks: one to three of them.
  const tracks = [0.6, 0.74, 0.88].filter((_, i) => i === 1 || r() > 0.4);
  tracks.forEach((radius) => root.add(new THREE.Line(circleGeometry(radius, 0, Math.PI * 2, 96), material(pale, 0.13))));

  // Two counter-rotating sets of arcs.
  const addArcs = (group: THREE.Group, radii: number[]) => {
    const count = 2 + Math.floor(r() * 3);
    for (let k = 0; k < count; k++) {
      const radius = radii[Math.floor(r() * radii.length)];
      const start = r() * Math.PI * 2;
      const len = 0.25 + r() * 1.3;
      const color = r() > 0.3 ? tint : pale;
      group.add(new THREE.Line(circleGeometry(radius, start, start + len, 40), material(color, 0.55 + r() * 0.4)));
    }
  };
  addArcs(spinA, [0.6, 0.66]);
  addArcs(spinB, [0.74, 0.8, 0.88]);

  // Radial ticks with a bump where the seed puts it.
  const tickCount = [24, 36, 48, 60, 72][Math.floor(r() * 5)];
  const peak = r() * Math.PI * 2;
  const width = 0.2 + r() * 0.5;
  const pos = new Float32Array(tickCount * 6);
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const d = Math.atan2(Math.sin(a - peak), Math.cos(a - peak));
    const len = 0.035 + Math.exp(-(d * d) / width) * 0.11 + (i % 6 === 0 ? 0.02 : 0);
    const r0 = 0.94;
    pos.set([Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * (r0 + len), Math.sin(a) * (r0 + len), 0], i * 6);
  }
  const tickGeom = new THREE.BufferGeometry();
  tickGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ticks.add(new THREE.LineSegments(tickGeom, material(tint, 0.6)));

  // Chrome sphere.
  const sphereMat = new THREE.ShaderMaterial({
    vertexShader: SPHERE_VERT,
    fragmentShader: SPHERE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTint: { value: tint },
      uTime: { value: 0 },
      uSeed: { value: r() * 10 },
      uOpacity: { value: 1 },
    },
  });
  const sphere = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), sphereMat);
  sphere.renderOrder = 2;
  root.add(sphere);

  const dir = r() > 0.5 ? 1 : -1;
  const speeds: [number, number, number] = [dir * (0.25 + r() * 0.5), -dir * (0.15 + r() * 0.4), 0.04 + r() * 0.08];
  return { root, spinA, spinB, ticks, lineMats, sphereMat, speeds };
}

/* ---------------------------------------------------------------------------
 * Layout per viewport, in canvas px with the origin at the centre, y up.
 * ------------------------------------------------------------------------- */

function layoutFor(w: number, h: number) {
  const desktop = w >= 1024;
  const core = desktop ? Math.max(22, Math.min(46, Math.min(w, h) * 0.05)) : 18;
  return {
    mobile: w < 640,
    // Nothing open: beside the title on desktop, centred on smaller screens.
    idleX: desktop ? w * 0.14 : 0,
    idleR: desktop ? Math.min(h * 0.36, w * 0.24) : Math.min(w * 0.38, h * 0.4),
    // An agent open: on desktop the circle moves aside to make room for its card.
    openX: desktop ? -w * 0.25 : 0,
    openR: desktop ? Math.min(h * 0.34, w * 0.15) : Math.min(w * 0.38, h * 0.4),
    core,
    openCore: desktop ? core * 0.8 : core,
  };
}

type Shared = {
  selected: MutableRefObject<number>;
  hovered: MutableRefObject<number>;
  reduce: MutableRefObject<boolean>;
  labelRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  hitRefs: MutableRefObject<(HTMLButtonElement | null)[]>;
};

function Orbit({ selected, hovered, reduce, labelRefs, hitRefs }: Shared) {
  const cores = useMemo(() => CASE_AGENTS.map(buildMiniCore), []);
  const state = useRef({
    angle: 0,
    speed: SPIN,
    open: 0,
    pos: CASE_AGENTS.map(() => ({ x: 0, y: 0, r: 0, ready: false })),
  });

  useEffect(
    () => () => {
      cores.forEach((c) =>
        c.root.traverse((o) => {
          const obj = o as THREE.Mesh;
          obj.geometry?.dispose();
          const mat = obj.material as THREE.Material | undefined;
          mat?.dispose();
        })
      );
    },
    [cores]
  );

  useFrame(({ size, clock }, delta) => {
    const { width: w, height: h } = size;
    const L = layoutFor(w, h);
    const s = state.current;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.1);
    const still = reduce.current;
    const sel = selected.current;
    const hov = hovered.current;

    // The circle turns slowly and comes to a stop while a core is under the cursor.
    s.speed = still ? 0 : approach(s.speed, hov >= 0 ? 0 : SPIN, 5, dt);
    s.angle += s.speed * dt;
    s.open = still ? (sel >= 0 ? 1 : 0) : approach(s.open, sel >= 0 ? 1 : 0, 6.5, dt);

    const o = s.open;
    const cx = lerp(L.idleX, L.openX, o);
    const R = lerp(L.idleR, L.openR, o);
    const ringCore = lerp(L.core, L.openCore, o);

    cores.forEach((core, i) => {
      // PM at the top, the rest counter-clockwise in order.
      const theta = Math.PI / 2 + i * STEP_ANGLE + s.angle;
      const isOpen = i === sel;
      const tx = isOpen ? cx : cx + Math.cos(theta) * R;
      const ty = isOpen ? 0 : Math.sin(theta) * R;
      const tr = isOpen ? R * CENTRE_CORE : ringCore * (i === hov ? 1.18 : 1);

      const p = s.pos[i];
      if (!p.ready || still) {
        p.x = tx;
        p.y = ty;
        p.r = tr;
        p.ready = true;
      } else {
        p.x = approach(p.x, tx, 8, dt);
        p.y = approach(p.y, ty, 8, dt);
        p.r = approach(p.r, tr, 7, dt);
      }

      const dim = sel >= 0 && !isOpen && i !== hov ? 0.55 : 1;
      core.root.position.set(p.x, p.y, 0);
      core.root.scale.setScalar(p.r);
      core.spinA.rotation.z += dt * core.speeds[0];
      core.spinB.rotation.z += dt * core.speeds[1];
      core.ticks.rotation.z += dt * core.speeds[2];
      core.lineMats.forEach((mat) => (mat.opacity = mat.userData.base * dim));
      core.sphereMat.uniforms.uOpacity.value = 0.35 + 0.65 * dim;
      core.sphereMat.uniforms.uTime.value = t;

      // Screen position of the core's centre (DOM y grows downwards).
      const sx = w / 2 + p.x;
      const sy = h / 2 - p.y;

      // Hit area: a round button over the core.
      const hit = hitRefs.current[i];
      if (hit) {
        const d = Math.max(36, p.r * 2);
        hit.style.width = `${d}px`;
        hit.style.height = `${d}px`;
        hit.style.transform = `translate3d(${sx - d / 2}px, ${sy - d / 2}px, 0)`;
      }

      // Label: inside the dial while on the circle, under the core once in the middle.
      const el = labelRefs.current[i];
      if (el) {
        const dx = p.x - cx;
        const dy = p.y;
        const dist = Math.hypot(dx, dy);
        const k = clamp01(dist / (R * 0.6));
        const ux = dist > 0.001 ? dx / dist : 0;
        const uy = dist > 0.001 ? dy / dist : 1;
        const inset = p.r + 8;
        const ox = lerp(0, -ux * inset, k);
        const oy = lerp(p.r + 14, uy * inset, k);
        const ax = lerp(-50, -50 - 50 * ux, k);
        const ay = lerp(0, -50 + 50 * uy, k);
        el.style.transform = `translate3d(${sx + ox}px, ${sy + oy}px, 0) translate(${ax}%, ${ay}%)`;
        el.style.opacity = String(sel >= 0 && !isOpen && i !== hov ? 0.6 : 1);
      }
    });
  });

  return (
    <>
      {cores.map((core, i) => (
        <primitive key={CASE_AGENTS[i].id} object={core.root} />
      ))}
    </>
  );
}

function Connector() {
  const stroke = 'rgba(180,235,235,0.35)';
  return (
    <>
      {/* Down on narrow screens, where the schema stacks */}
      <svg width="10" height="16" viewBox="0 0 10 16" className="ml-4 shrink-0 sm:hidden" aria-hidden>
        <line x1="5" y1="0" x2="5" y2="15" stroke={stroke} strokeWidth="1" />
        <path d="M1.5 11 L5 15.5 L8.5 11" fill="none" stroke={stroke} strokeWidth="1" />
      </svg>
      <svg width="28" height="10" viewBox="0 0 28 10" className="hidden shrink-0 sm:block" aria-hidden>
        <line x1="0" y1="5" x2="26" y2="5" stroke={stroke} strokeWidth="1" />
        <path d="M22 1.5 L26.5 5 L22 8.5" fill="none" stroke={stroke} strokeWidth="1" />
      </svg>
    </>
  );
}

function AgentPanel({ agent, lang }: { agent: CaseAgentInfo; lang: Lang }) {
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  return (
    <motion.div
      key={`${agent.id}-${lang}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-2xl"
    >
      <div className="font-mono text-[12px]" style={{ color: agent.color }}>
        {agent.label}
      </div>
      <h3 className="mt-1 font-[var(--font-display)] text-[26px] leading-tight font-semibold sm:text-4xl">
        {agent.name[lang]}
      </h3>
      <div className="mt-1.5 font-mono text-[11px] text-[var(--faint)]">
        {t('modelo', 'model')}: <span className="text-[var(--dim)]">{agent.modelFamily}</span>
      </div>
      <p className="mt-3 hidden text-[15px] leading-relaxed text-[var(--dim)] sm:block">{agent.tagline[lang]}</p>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-8">
        <div>
          <h4 className="text-[13px] font-medium text-[var(--fg)]">{t('Qué hace', 'What it does')}</h4>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-[var(--dim)] sm:text-[14px]">
            {agent.does[lang].map((item) => (
              <li key={item} className="border-l border-[var(--line)] pl-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-[13px] font-medium text-[var(--amber)]">{t('Qué no hace nunca', 'What it never does')}</h4>
          <p className="mt-2 border-l border-[var(--amber)]/50 pl-3 text-[13px] leading-snug text-[var(--fg)] sm:text-[14px]">
            {agent.neverDoes[lang]}
          </p>
        </div>
      </div>

      {/* Schema: receives -> agent -> produces, who takes it next, and its limit */}
      <div className="mt-6 border-t border-[var(--line)] pt-4 sm:mt-8">
        <h4 className="text-[13px] font-medium text-[var(--fg)]">{t('Esquema', 'Schema')}</h4>
        <div className="mt-3 grid grid-cols-1 items-center justify-items-start gap-1.5 sm:grid-cols-[1fr_auto_auto_auto_1fr] sm:gap-3">
          <div>
            <div className="font-mono text-[10px] text-[var(--faint)]">{t('recibe', 'receives')}</div>
            <p className="text-[13px] leading-snug text-[var(--fg)]">{agent.schema.receives[lang]}</p>
          </div>
          <Connector />
          <div
            className="border px-3 py-1.5 font-mono text-[12px] whitespace-nowrap"
            style={{ borderColor: agent.color, color: agent.color }}
          >
            {agent.label}
          </div>
          <Connector />
          <div>
            <div className="font-mono text-[10px] text-[var(--faint)]">{t('produce', 'produces')}</div>
            <p className="text-[13px] leading-snug text-[var(--fg)]">{agent.schema.produces[lang]}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px] leading-snug">
          <dt className="font-mono text-[11px] text-[var(--faint)]">{t('pasa a', 'hands to')}</dt>
          <dd className="text-[var(--fg)]">{agent.schema.handsTo[lang]}</dd>
          <dt className="font-mono text-[11px] text-[var(--amber)]">{t('límite', 'limit')}</dt>
          <dd className="text-[var(--fg)]">{agent.schema.limit[lang]}</dd>
        </dl>
      </div>
    </motion.div>
  );
}

/**
 * The nine agents, orbiting. Hover one to stop the circle, click it to bring
 * it to the middle and read what it does.
 */
export function AgentsOrbit({ lang }: { lang: Lang }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hitRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedRef = useRef(-1);
  const hoveredRef = useRef(-1);
  const reduceRef = useRef(false);
  const [selected, setSelected] = useState(-1);
  const [inView, setInView] = useState(false);
  const t = (es: string, en: string) => (lang === 'es' ? es : en);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceRef.current = mq.matches;
    const onChange = () => (reduceRef.current = mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '200px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const select = (i: number) => {
    selectedRef.current = i;
    setSelected(i);
    // On narrow screens the card opens below the circle: bring both into view.
    if (i >= 0 && window.innerWidth < 1024 && stageRef.current) {
      const top = stageRef.current.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: reduceRef.current ? 'auto' : 'smooth' });
    }
  };

  useEffect(() => {
    if (selected < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const agent = selected >= 0 ? CASE_AGENTS[selected] : null;

  return (
    <section
      id="agents"
      data-open={agent ? agent.id : ''}
      className="relative border-t border-[var(--line)] lg:h-[calc(100vh-4rem)] lg:min-h-[640px]"
    >
      {/* Intro: above the circle on small screens, beside it on desktop */}
      <motion.div
        initial={false}
        animate={{ opacity: agent ? 0 : 1 }}
        transition={{ duration: 0.3 }}
        className={`relative z-[2] px-4 pt-16 sm:px-8 lg:pointer-events-none lg:absolute lg:top-1/2 lg:left-[6%] lg:max-w-md lg:-translate-y-1/2 lg:p-0 ${agent ? 'lg:invisible' : ''}`}
      >
        <h2 className="font-[var(--font-display)] text-[28px] leading-tight font-semibold tracking-tight sm:text-4xl">
          {t('Nueve agentes, cada uno con su límite', 'Nine agents, each with its limit')}
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)] sm:text-[15px]">
          {t(
            'Cada uno sabe qué le toca y qué no puede tocar. Pulsa un núcleo para ver qué hace; con el cursor encima, el círculo se para.',
            'Each one knows what is its job and what it must not touch. Click a core to see what it does; with the cursor over one, the circle stops.'
          )}
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-[var(--dim)] lg:mt-6 lg:flex-col">
          {CATEGORY_LABELS.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <span className="inline-block h-px w-5" style={{ background: c.color }} />
              {c[lang]}
            </li>
          ))}
        </ul>
      </motion.div>

      {/* The circle */}
      <div ref={stageRef} className="relative h-[420px] overflow-hidden sm:h-[540px] lg:absolute lg:inset-0 lg:h-auto">
        <div className="absolute inset-0">
          <ShaderSafeBoundary fallback={null}>
            <Canvas
              orthographic
              frameloop={inView ? 'always' : 'never'}
              camera={{ position: [0, 0, 100], zoom: 1, near: 0.1, far: 1000 }}
              dpr={[1, 2]}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            >
              <Orbit
                selected={selectedRef}
                hovered={hoveredRef}
                reduce={reduceRef}
                labelRefs={labelRefs}
                hitRefs={hitRefs}
              />
            </Canvas>
          </ShaderSafeBoundary>
        </div>

        {/* Names, placed every frame from the canvas */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {CASE_AGENTS.map((a, i) => (
            <div
              key={a.id}
              ref={(el) => {
                labelRefs.current[i] = el;
              }}
              className="absolute top-0 left-0 font-mono text-[9px] whitespace-nowrap will-change-transform sm:text-[11px]"
              style={{ color: a.color }}
            >
              {a.label}
            </div>
          ))}
        </div>

        {/* One round button over each core */}
        <div className="absolute inset-0" role="group" aria-label={t('Agentes', 'Agents')}>
          {CASE_AGENTS.map((a, i) => (
            <button
              key={a.id}
              type="button"
              ref={(el) => {
                hitRefs.current[i] = el;
              }}
              aria-label={a.name[lang]}
              aria-pressed={selected === i}
              onPointerEnter={() => (hoveredRef.current = i)}
              onPointerLeave={() => (hoveredRef.current = hoveredRef.current === i ? -1 : hoveredRef.current)}
              onFocus={() => (hoveredRef.current = i)}
              onBlur={() => (hoveredRef.current = hoveredRef.current === i ? -1 : hoveredRef.current)}
              onClick={() => select(selected === i ? -1 : i)}
              className="absolute top-0 left-0 cursor-pointer rounded-full outline-offset-2 will-change-transform focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--teal)]"
            />
          ))}
        </div>
      </div>

      {/* The open agent's card: beside the circle on desktop, below it elsewhere */}
      {agent && (
        <div className="relative z-[2] px-4 pt-6 pb-16 sm:px-8 lg:absolute lg:top-0 lg:right-[4%] lg:bottom-0 lg:left-[46%] lg:flex lg:items-center lg:p-0">
          <div className="w-full max-w-2xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => select(-1)}
                className="cursor-pointer font-mono text-[11px] text-[var(--dim)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:text-[var(--fg)]"
              >
                {t('Cerrar', 'Close')}
              </button>
            </div>
            <AgentPanel key={`${agent.id}-${lang}`} agent={agent} lang={lang} />
          </div>
        </div>
      )}
    </section>
  );
}
