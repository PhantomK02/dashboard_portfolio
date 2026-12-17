import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Lang } from '../data/caseContent';
import {
  CORE_LABELS,
  HUD_SCENARIOS,
  STAGES,
  TARS_REPO_URL,
  TARS_SYSTEMS,
  TONE_COLOR,
  type HudLine,
  type HudStep,
} from '../data/tarsContent';
import { LineLink } from './PortfolioHero';
import { TarsCore3D } from './TarsCore3D';
import { cn } from './ui/Primitives';

const EASE = [0.22, 1, 0.36, 1] as const;

function ChatLine({ line, lang }: { line: HudLine; lang: Lang }) {
  if (line.who === 'user') {
    return (
      <div className="ml-auto max-w-[85%] rounded-xl border border-[var(--line)] bg-[rgba(72,229,212,0.06)] px-3.5 py-2 text-[14px] text-[var(--fg)]">
        {line.text[lang]}
      </div>
    );
  }
  if (line.who === 'event') {
    return (
      <p className="font-mono text-[11.5px] leading-relaxed break-words text-[var(--faint)]">
        {line.text[lang].startsWith('delegate.py') && <span className="text-[var(--dim)]">Bash </span>}
        {line.text[lang]}
      </p>
    );
  }
  return (
    <div className="max-w-[92%]">
      <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--teal)]">TARS</p>
      <p className="mt-1 text-[14px] leading-relaxed text-[var(--fg)]">{line.text[lang]}</p>
      {line.items && (
        <ul className="mt-1.5 space-y-1 text-[13.5px] leading-relaxed text-[var(--fg)]/85">
          {line.items.map((it) => (
            <li key={it.en} className="border-l border-[var(--line)] pl-3">
              {it[lang]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Latest order shown up to a step: steps without `order` keep the previous one. */
function orderAt(steps: HudStep[], idx: number) {
  for (let i = idx; i >= 0; i--) if (steps[i].order) return steps[i].order;
  return undefined;
}

/**
 * TARS, told with a simulated HUD: the visitor picks an example order and
 * watches the core, the systems rail, the chat and the path of the order
 * through the real pieces of TARS, one step at a time.
 */
export function TarsSection({ lang }: { lang: Lang }) {
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  const hudRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [sid, setSid] = useState(0);
  const [stepIdx, setStepIdx] = useState(-1);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  // `near` mounts the WebGL core only around the viewport; `inView` drives playback.
  useEffect(() => {
    const el = hudRef.current;
    if (!el) return;
    const nearObs = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '400px 0px' });
    const viewObs = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    nearObs.observe(el);
    viewObs.observe(el);
    return () => {
      nearObs.disconnect();
      viewObs.disconnect();
    };
  }, []);

  const scenario = HUD_SCENARIOS[sid];
  const last = scenario.steps.length - 1;

  // First time the HUD is seen, the first example starts on its own.
  useEffect(() => {
    if (inView && stepIdx === -1) setStepIdx(reduce ? last : 0);
  }, [inView, stepIdx, reduce, last]);

  useEffect(() => {
    if (!inView || stepIdx < 0 || stepIdx >= last) return;
    const id = window.setTimeout(() => setStepIdx((i) => i + 1), scenario.steps[stepIdx].ms);
    return () => window.clearTimeout(id);
  }, [inView, stepIdx, last, scenario]);

  const play = (i: number) => {
    setSid(i);
    setStepIdx(reduce ? HUD_SCENARIOS[i].steps.length - 1 : 0);
  };

  const shown = Math.max(stepIdx, 0);
  const step = scenario.steps[shown];
  const started = stepIdx >= 0;
  const done = stepIdx === last;
  const core = started ? step.core : 'idle';
  const order = started ? orderAt(scenario.steps, shown) : undefined;
  const lines = started
    ? scenario.steps.slice(0, shown + 1).flatMap((s, i) => (s.line ? [{ line: s.line, key: `${scenario.id}-${i}` }] : []))
    : [];
  const stage = STAGES.find((s) => s.id === step.stage) ?? STAGES[0];
  const activeSystem = order ? TARS_SYSTEMS.find((s) => s.id === order.system) : undefined;

  return (
    <section id="tars" className="relative scroll-mt-16 border-b border-[var(--line)]">
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-brand text-[clamp(44px,6vw,72px)] leading-none font-extralight tracking-[0.14em]">TARS</h2>
            <p className="mt-6 max-w-[40ch] font-[var(--font-display)] text-[clamp(22px,2.4vw,30px)] leading-snug font-medium tracking-tight">
              {t(
                'Un asistente al que hablas por voz o por texto. Él no hace el trabajo: se lo encarga al equipo de agentes adecuado.',
                'An assistant you talk to by voice or text. It does not do the work: it hands it to the right team of agents.'
              )}
            </p>
          </div>
          <div className="space-y-4 text-[15px] leading-relaxed text-[var(--dim)] lg:col-span-5 lg:pt-3">
            <p>
              {t(
                'Resume el correo, el calendario y las reuniones; encarga cambios de código a agentes que planifican, programan, pasan los tests y revisan; y lleva proyectos enteros con CASE. Todo corre en local.',
                'It summarises mail, calendar and meetings; hands code changes to agents that plan, write, run the tests and review; and runs whole projects with CASE. Everything runs locally.'
              )}
            </p>
            <p>
              {t(
                'Ves a los agentes trabajar alrededor de un núcleo en 3D, y el HUD sigue el estado de cada orden sin gastar llamadas al modelo.',
                'You watch the agents work around a 3D core, and the HUD follows each order’s state without spending calls to the model.'
              )}
            </p>
            <p className="font-mono text-[12px] text-[var(--faint)]">
              Claude Agent SDK · Python · FastAPI · WebSocket · React 19 · three.js
            </p>
          </div>
        </div>

        {/* The simulated HUD */}
        <div className="mt-14">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <p className="text-[15px] text-[var(--fg)]">
              {t('Pruébalo: elige una orden y mira qué pasa dentro.', 'Try it: pick an order and watch what happens inside.')}
            </p>
            <p className="text-[12px] text-[var(--faint)]">
              {t('Simulación con órdenes y datos de ejemplo.', 'Simulation with example orders and data.')}
            </p>
          </div>

          <div
            ref={hudRef}
            data-scenario={scenario.id}
            data-step={stepIdx}
            data-done={done ? 'true' : 'false'}
            className="overflow-hidden rounded-xl border border-[var(--line)] bg-[#050c14]/85"
          >
            {/* head */}
            <div className="flex h-11 items-center justify-between border-b border-[var(--line)] px-4">
              <span className="font-[var(--font-display)] text-[14px] font-semibold tracking-[0.2em]">TARS</span>
              <span className="font-mono text-[11px] text-[var(--faint)]">127.0.0.1</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)_minmax(0,1.05fr)]">
              {/* rail: the systems hub */}
              <aside
                aria-label={t('Sistemas de agentes', 'Agent systems')}
                className="hidden border-r border-[var(--line)] p-4 lg:block"
              >
                <p className="mb-3 font-mono text-[11px] tracking-[0.12em] text-[var(--faint)] uppercase">
                  {t('Sistemas', 'Systems')}
                </p>
                <ul className="space-y-3">
                  {TARS_SYSTEMS.map((sys) => {
                    const active = order?.system === sys.id;
                    return (
                      <li
                        key={sys.id}
                        className={cn(
                          'rounded-xl border p-3 transition-colors duration-500',
                          active ? 'border-[rgba(245,177,76,0.45)]' : 'border-[var(--line)]'
                        )}
                      >
                        <p className="text-[13.5px] font-medium text-[var(--fg)]">{sys.name[lang]}</p>
                        <p className="mt-0.5 h-4 text-[11.5px]" style={{ color: active ? TONE_COLOR[order!.tone] : 'var(--faint)' }}>
                          {active ? order!.state[lang] : t('En espera', 'Idle')}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {sys.agents.map((a) => {
                            const on = active && order!.agents.includes(a.id);
                            return (
                              <span
                                key={a.id}
                                className={cn(
                                  'rounded-md border px-1.5 py-0.5 text-[11px] transition-colors duration-300',
                                  on
                                    ? 'border-[var(--amber)] text-[var(--amber)]'
                                    : 'border-[var(--line)] text-[var(--dim)]'
                                )}
                              >
                                {a.label[lang]}
                              </span>
                            );
                          })}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              {/* core */}
              <div className="relative flex flex-col items-center justify-center border-b border-[var(--line)] px-4 py-6 lg:border-r lg:border-b-0">
                <div className="w-full max-w-[300px]">
                  {near ? (
                    <TarsCore3D state={core} lang={lang} size="stage" showBadge={false} />
                  ) : (
                    <div className="aspect-square w-full" />
                  )}
                </div>
                <p className="mt-2 font-mono text-[11px] tracking-[0.16em] text-[var(--dim)] uppercase">
                  {CORE_LABELS[core][lang]}
                </p>
                <p className="mt-2 h-5 text-center text-[12.5px]" style={{ color: order ? TONE_COLOR[order.tone] : undefined }}>
                  {activeSystem && order
                    ? `${activeSystem.name[lang]}${
                        order.agents.length
                          ? ' · ' +
                            order.agents
                              .map((id) => activeSystem.agents.find((a) => a.id === id)?.label[lang])
                              .join(', ')
                          : ''
                      } · ${order.state[lang]}`
                    : ''}
                </p>
              </div>

              {/* chat + input */}
              <div className="flex min-h-[380px] flex-col lg:h-[460px]">
                <div className="flex min-h-0 flex-1 flex-col justify-end gap-3.5 overflow-hidden px-4 py-4">
                  <AnimatePresence initial={false}>
                    {lines.map(({ line, key }) => (
                      <motion.div
                        key={key}
                        layout="position"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: EASE }}
                      >
                        <ChatLine line={line} lang={lang} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                <div className="border-t border-[var(--line)] px-4 py-3">
                  <p className="mb-2 text-[12px] text-[var(--faint)]">
                    {done ? t('Prueba otra orden:', 'Try another order:') : t('Órdenes de ejemplo:', 'Example orders:')}
                  </p>
                  <div className="flex flex-col items-start gap-1.5">
                    {HUD_SCENARIOS.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => play(i)}
                        aria-pressed={i === sid && started}
                        className={cn(
                          'cursor-pointer text-left text-[13.5px] underline-offset-[5px] transition-colors',
                          i === sid && started
                            ? 'text-[var(--fg)] underline decoration-[var(--teal)]'
                            : 'text-[var(--dim)] underline decoration-[var(--line)] hover:text-[var(--fg)]'
                        )}
                      >
                        {s.prompt[lang]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Path of the order through TARS */}
          <div className="mt-6">
            <ol className="hidden grid-cols-6 lg:grid">
              {STAGES.map((s) => {
                const on = started && s.id === stage.id;
                return (
                  <li
                    key={s.id}
                    className={cn(
                      'border-t pt-2.5 pr-3 text-[13px] transition-colors duration-300',
                      on ? 'border-[var(--teal)] text-[var(--fg)]' : 'border-[var(--line)] text-[var(--faint)]'
                    )}
                  >
                    {s.name[lang]}
                  </li>
                );
              })}
            </ol>
            <p className="mt-1 text-[13px] text-[var(--teal)] lg:hidden">{stage.name[lang]}</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={started ? stage.id : 'intro'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-3 min-h-[3.2em] max-w-[78ch] text-[15px] leading-relaxed text-[var(--dim)]"
              >
                {stage.detail[lang]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Launch video */}
        <div className="mt-16 grid grid-cols-1 gap-6 border-t border-[var(--line)] pt-10 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <h3 className="font-[var(--font-display)] text-[22px] font-semibold tracking-tight">
              {t('El vídeo de lanzamiento', 'The launch video')}
            </h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)]">
              {t(
                'Una recreación con datos de ejemplo, grabada con la primera versión del HUD. La interfaz de hoy es la de la simulación de arriba.',
                'A recreation with example data, recorded with the first version of the HUD. Today’s interface is the one in the simulation above.'
              )}
            </p>
            <div className="mt-5">
              <LineLink href={TARS_REPO_URL}>github.com/PhantomK02/tars_HUD</LineLink>
            </div>
          </div>
          <div className="lg:col-span-8">
            <video
              className="aspect-video w-full rounded-xl border border-[var(--line)] bg-black"
              src="./media/tars.mp4"
              poster="./media/tars-poster.jpg"
              controls
              playsInline
              preload="none"
            />
          </div>
        </div>

        {/* Bridge to CASE */}
        <div className="mt-16 border-t border-[var(--line)] pt-8">
          <p className="max-w-[56ch] font-[var(--font-display)] text-[clamp(20px,2.2vw,26px)] leading-snug font-medium tracking-tight">
            {t(
              'TARS es con quien hablas. Cuando le pides software, el trabajo lo hace CASE, por dentro.',
              'TARS is who you talk to. When you ask it for software, CASE does the work, inside.'
            )}
          </p>
          <div className="mt-5">
            <LineLink href="#case" external={false}>
              {t('Entrar en CASE', 'Go into CASE')}
            </LineLink>
          </div>
        </div>
      </div>
    </section>
  );
}
