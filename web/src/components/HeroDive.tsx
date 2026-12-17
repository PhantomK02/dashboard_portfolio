import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { motion, transform, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react';
import { Canvas, useFrame } from '@react-three/fiber';
import { LiquidMetal } from '@paper-design/shaders-react';
import { GalaxyBackdrop } from './GalaxyBackdrop';
import { CoreRig, ShaderSafeBoundary, STATE_CONFIG, type CoreState } from './TarsCore3D';
import type { Lang } from '../data/caseContent';

// Motion would hand keyframe-form scroll transforms of opacity to the native
// ScrollTimeline, which computes the wrong ranges for this sticky track; the
// function form keeps them on the JS path.
function useRange(
  value: MotionValue<number>,
  input: number[],
  output: number[],
  ease?: (x: number) => number
): MotionValue<number> {
  return useTransform(value, (v) => transform(v, input, output, ease ? { ease } : undefined));
}

function useRangeVh(value: MotionValue<number>, input: number[], output: number[]): MotionValue<string> {
  return useTransform(value, (v) => `${transform(v, input, output)}vh`);
}

const SPHERE_RES = 3;

/** Size of the core at rest, in CSS px: min(78vw, 46vh, 440px). */
function readCoreSize() {
  if (typeof window === 'undefined') return 440;
  return Math.min(window.innerWidth * 0.78, window.innerHeight * 0.46, 440);
}

function useCoreSize() {
  const [size, setSize] = useState(readCoreSize);
  useEffect(() => {
    const onResize = () => setSize(readCoreSize());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

/**
 * The rig was designed for a square canvas of coreSize px seen from z = 6.4.
 * On a full-height canvas the same framing needs z scaled by height/coreSize;
 * dividing by the zoom moves the camera in instead of enlarging pixels, so the
 * outer ring and ticks stay sharp and never hit a canvas edge.
 */
function DiveCamera({ zoom, coreSize }: { zoom: MotionValue<number>; coreSize: number }) {
  useFrame(({ camera, size }) => {
    const z = (6.4 * (size.height / coreSize)) / Math.max(0.001, zoom.get());
    if (Math.abs(camera.position.z - z) > 1e-4) {
      camera.position.z = z;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/**
 * Opening scene. A galaxy wraps the CASE core; scrolling down dives into the
 * core until the frame becomes its liquid chrome interior, where the first
 * explanation is shown over a dark veil so it stays readable.
 */
export function HeroDive({ lang, progress }: { lang: Lang; progress?: MotionValue<number> }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const { scrollYProgress: p } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
  const coreSize = useCoreSize();

  const [coreState, setCoreState] = useState<CoreState>('listening');
  const [showGalaxy, setShowGalaxy] = useState(true);
  const [showCore, setShowCore] = useState(true);

  useMotionValueEvent(p, 'change', (v) => {
    setCoreState(v < 0.12 ? 'listening' : 'thinking');
    setShowGalaxy(v < 0.72);
    setShowCore(v < 0.66);
    progress?.set(v);
  });

  const dive = useRange(p, [0, 0.58], [0, 1]);

  const titleY = useRangeVh(p, [0.02, 0.32], [0, -38]);
  const subtitleY = useRangeVh(p, [0.02, 0.32], [0, 32]);
  const introOpacity = useRange(p, [0.08, 0.26], [1, 0]);
  const hintOpacity = useRange(p, [0, 0.06], [1, 0]);

  const coreZoom = useRange(p, [0.04, 0.58], [1, 7.5], (x) => x * x * x);
  const coreOpacity = useRange(p, [0.46, 0.6], [1, 0]);

  const galaxyOpacity = useRange(p, [0.5, 0.64], [1, 0]);

  const insideOpacity = useRange(p, [0.6, 0.7, 0.88, 0.96], [0, 1, 1, 0]);
  const insideY = useRange(p, [0.6, 0.72], [40, 0]);

  const cfg = STATE_CONFIG[coreState];
  // The sphere is drawn at SPHERE_RES times its resting size and scaled by
  // zoom / SPHERE_RES, so at full zoom its canvas is enlarged far less.
  const sphereSize = coreSize * 0.31 * SPHERE_RES;
  const sphereScale = useTransform(coreZoom, (z) => z / SPHERE_RES);
  const t = (es: string, en: string) => (lang === 'es' ? es : en);

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    pointerRef.current = {
      x: (e.clientX / window.innerWidth - 0.5) * 2,
      y: (e.clientY / window.innerHeight - 0.5) * 2,
    };
  };

  return (
    <section
      ref={trackRef}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      className="relative h-[360vh]"
      aria-label="CASE"
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* Layer 1: galaxy shaped around the core */}
        <motion.div style={{ opacity: galaxyOpacity }} className="absolute inset-0">
          {showGalaxy && <GalaxyBackdrop dive={dive} className="h-full w-full" />}
        </motion.div>

        {/* Layer 2, the chrome interior, is the page-wide ChromeBackdrop behind this scene. */}

        {/* Layer 3: the core's rings on a full-screen canvas below the header; the camera dives in */}
        <motion.div style={{ opacity: coreOpacity }} className="absolute inset-x-0 top-16 bottom-0">
          {showCore && (
            <ShaderSafeBoundary fallback={null}>
              <Canvas
                camera={{ position: [0, 0, 12], fov: 45, near: 0.05, far: 100 }}
                dpr={[1, 2]}
                gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
              >
                <DiveCamera zoom={coreZoom} coreSize={coreSize} />
                <CoreRig state={coreState} pointerRef={pointerRef} />
              </Canvas>
            </ShaderSafeBoundary>
          )}
        </motion.div>

        {/* Layer 4: the chrome sphere at the centre of the rings, scaled by the same zoom */}
        <div className="pointer-events-none absolute inset-x-0 top-16 bottom-0 flex items-center justify-center">
          <motion.div
            style={{
              scale: sphereScale,
              opacity: coreOpacity,
              width: sphereSize,
              height: sphereSize,
              borderWidth: SPHERE_RES,
            }}
            className="relative shrink-0 overflow-hidden rounded-full border border-[rgba(180,235,235,0.2)] will-change-transform"
          >
            {showCore && (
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
            )}
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 52% 52%, rgba(234,244,245,0.42) 0%, rgba(72,229,212,0.16) 28%, rgba(3,7,13,0.12) 64%, rgba(3,7,13,0.72) 100%)',
              }}
            />
          </motion.div>
        </div>

        {/* Layer 5: title above the core, subtitle below */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-16">
          <motion.h1
            style={{ y: titleY, opacity: introOpacity }}
            className="font-brand text-[clamp(56px,12vh,132px)] leading-none font-extralight tracking-[0.14em] text-[var(--fg)]"
          >
            CASE
          </motion.h1>
          <div style={{ height: coreSize }} />
          <motion.p
            style={{ y: subtitleY, opacity: introOpacity }}
            className="mt-2 max-w-[34ch] px-6 text-center text-[clamp(17px,2.3vh,21px)] leading-snug text-[var(--fg)]"
          >
            {t(
              'Nueve agentes de IA. Uno escribe el código, otro intenta romperlo y tú decides.',
              'Nine AI agents. One writes the code, another tries to break it, and you decide.'
            )}
          </motion.p>
          <motion.span
            style={{ opacity: hintOpacity }}
            className="absolute bottom-7 font-mono text-[11px] tracking-[0.2em] text-[var(--dim)] uppercase"
          >
            {t('Baja para entrar', 'Scroll to enter')}
          </motion.span>
        </div>

        {/* Layer 6: first explanation, inside the chrome */}
        <motion.div
          style={{ opacity: insideOpacity, y: insideY }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 pt-16"
        >
          <div className="max-w-3xl text-center">
            <h2 className="font-[var(--font-display)] text-[clamp(30px,4.4vw,54px)] leading-[1.08] font-semibold tracking-tight text-[var(--fg)]">
              {t(
                'Le pides una funcionalidad a TARS. Dentro, un equipo la lleva hasta una pull request.',
                'You ask TARS for a feature. Inside, a team takes it all the way to a pull request.'
              )}
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-[var(--fg)]/85">
              {t(
                'CASE reparte cada petición entre roles con límites claros, hace que Gemini intente tumbar lo que propone Claude antes de programar y guarda cada decisión en Markdown, en tu disco.',
                'CASE splits each request across roles with clear limits, has Gemini try to knock down what Claude proposes before any code is written, and keeps every decision in Markdown on your own disk.'
              )}
            </p>
            <p className="mx-auto mt-5 max-w-xl border-t border-[var(--line)] pt-4 text-[14px] leading-relaxed text-[var(--dim)]">
              {t(
                'TARS es un hub de agentes de IA al que hablas por voz o por texto. CASE es su equipo de desarrollo, y también funciona solo, desde Claude Code.',
                'TARS is a hub of AI agents you talk to by voice or text. CASE is its development team, and it also works on its own, from Claude Code.'
              )}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
