import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { SCROLLY_FILES, SCROLLY_STEPS, type Lang, type ScrollyStep } from '../data/caseContent';
import { cn } from './ui/Primitives';

const STEP_COUNT = SCROLLY_STEPS.length;

/** Files that already exist before the session starts. */
const PRESENT_FROM_START = new Set(['project.md', 'journal/2026-12-14.md']);

const KANBAN_COLUMNS = [
  { key: 'backlog', es: 'Backlog', en: 'Backlog' },
  { key: 'in_progress', es: 'En curso', en: 'In progress' },
  { key: 'review', es: 'Review', en: 'Review' },
  { key: 'done', es: 'Done', en: 'Done' },
] as const;

function MiniKanban({ step, lang }: { step: ScrollyStep; lang: Lang }) {
  return (
    <div>
      <div className="flex items-baseline justify-between font-mono text-[11px] text-[var(--dim)]">
        <span>{lang === 'es' ? 'Tablero' : 'Board'}</span>
        <span className="text-[var(--faint)]">nova-shop</span>
      </div>
      <div className="mt-2 grid grid-cols-4 divide-x divide-[var(--line)] border-y border-[var(--line)]">
        {KANBAN_COLUMNS.map((col) => {
          const here = step.kanbanColumn === col.key;
          return (
            <div key={col.key} className="min-h-[92px] min-w-0 px-2 py-2">
              <div className="font-mono text-[10px] text-[var(--faint)]">{col[lang]}</div>
              {col.key === 'backlog' && (
                <div className="mt-2 border-l border-[var(--line)] pl-2 text-[11px] leading-snug text-[var(--faint)]">
                  <span className="block font-mono text-[10px]">SHOP-015</span>
                  {lang === 'es' ? 'Emails post-compra' : 'Order receipts'}
                </div>
              )}
              {here && (
                <motion.div
                  key={`${step.id}-${col.key}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-2 border-l-2 pl-2 text-[11px] leading-snug"
                  style={{ borderColor: step.color }}
                >
                  <span className="block font-mono text-[10px] text-[var(--fg)]">SHOP-014</span>
                  <span className="block text-[var(--fg)]">Apple Pay</span>
                  <span className="mt-1 block text-[var(--dim)]">{step.kanbanNote[lang]}</span>
                  {step.pr && <span className="mt-1 block font-mono text-[10px] text-[var(--ok)]">{step.pr}</span>}
                </motion.div>
              )}
              {col.key === 'done' && (
                <div className="mt-2 text-[10.5px] leading-snug text-[var(--faint)]">
                  {lang === 'es' ? 'Solo la mueves tú' : 'Only you move it here'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FolderList({ stepIdx, lang }: { stepIdx: number; lang: Lang }) {
  const step = SCROLLY_STEPS[stepIdx];
  const created = new Set(PRESENT_FROM_START);
  SCROLLY_STEPS.slice(0, stepIdx + 1).forEach((s) => s.files.forEach((f) => created.add(f.path)));
  const touched = new Map(step.files.map((f) => [f.path, f.change]));

  return (
    <div>
      <div className="flex items-baseline justify-between font-mono text-[11px] text-[var(--dim)]">
        <span>{lang === 'es' ? 'Carpeta del proyecto' : 'Project folder'}</span>
        <span className="text-[var(--faint)]">projects/nova-shop/</span>
      </div>
      <ul className="mt-2 space-y-1 font-mono text-[11.5px]">
        {SCROLLY_FILES.filter((f) => created.has(f)).map((file) => {
          const change = touched.get(file);
          return (
            <motion.li
              key={file}
              layout="position"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-baseline justify-between gap-3"
            >
              <span className={cn('truncate', change ? 'text-[var(--fg)]' : 'text-[var(--faint)]')}>{file}</span>
              {change && (
                <span className="shrink-0 text-[10px]" style={{ color: step.color }}>
                  {change === 'new' ? (lang === 'es' ? 'nuevo' : 'new') : lang === 'es' ? 'editado' : 'edited'}
                </span>
              )}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Worked example. A TARS chat fills up as you scroll: your request, then each
 * agent's turn in its colour. On the right, what that turn produced.
 */
export function ScrollyDemo({ lang }: { lang: Lang }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ step: 0, sub: 0 });

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const x = Math.max(0, Math.min(0.9999, v)) * STEP_COUNT;
    const step = Math.floor(x);
    const sub = Math.round((x - step) * 10) / 10;
    setPos((prev) => (prev.step === step && prev.sub === sub ? prev : { step, sub }));
  });

  const jumpToStep = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + scrollable * ((index + 0.55) / STEP_COUNT), behavior: 'smooth' });
  };

  const stepIdx = pos.step;
  const step = SCROLLY_STEPS[stepIdx];

  // Every message up to the current step; a step with two turns shows the second a little later.
  const visible = SCROLLY_STEPS.slice(0, stepIdx + 1).flatMap((s, i) => {
    if (i < stepIdx || s.messages.length === 1) return s.messages.map((m, j) => ({ m, key: `${s.id}-${j}` }));
    const shown = Math.min(s.messages.length, 1 + Math.floor(pos.sub / 0.4));
    return s.messages.slice(0, shown).map((m, j) => ({ m, key: `${s.id}-${j}` }));
  });

  return (
    <section id="demo" className="relative border-t border-[var(--line)]">
      <div className="mx-auto max-w-7xl px-4 pt-20 pb-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <h2 className="font-[var(--font-display)] text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:col-span-7">
            {lang === 'es'
              ? 'Una petición real, de la conversación a la pull request'
              : 'One real request, from the conversation to the pull request'}
          </h2>
          <p className="text-[15px] leading-relaxed text-[var(--dim)] lg:col-span-5 lg:pt-2">
            {lang === 'es'
              ? 'Nova Shop quiere Apple Pay. Baja despacio: cada agente habla en su turno y a la derecha ves lo que deja hecho.'
              : 'Nova Shop wants Apple Pay. Scroll slowly: each agent speaks in turn, and on the right you see what it leaves done.'}
          </p>
        </div>
      </div>

      <div ref={trackRef} className="relative h-[480vh]">
        <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col">
          <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-4 pt-4 pb-6 sm:px-6 lg:px-8">
            {/* Progress, by agent */}
            <nav aria-label={lang === 'es' ? 'Pasos del ejemplo' : 'Example steps'} className="shrink-0">
              <ol className="flex gap-x-5 overflow-x-auto font-mono text-[11px] whitespace-nowrap sm:gap-x-7">
                {SCROLLY_STEPS.map((s, i) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => jumpToStep(i)}
                      className={cn(
                        'cursor-pointer border-b pb-1.5 transition-colors',
                        i === stepIdx ? 'text-[var(--fg)]' : i < stepIdx ? 'text-[var(--dim)]' : 'text-[var(--faint)]'
                      )}
                      style={{ borderColor: i === stepIdx ? s.color : 'transparent' }}
                    >
                      {s.navLabel}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="h-px w-full bg-[var(--line)]">
                <div
                  className="h-px transition-[width] duration-200"
                  style={{ width: `${((stepIdx + pos.sub) / STEP_COUNT) * 100}%`, background: step.color }}
                />
              </div>
            </nav>

            <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-4 lg:grid-cols-12 lg:grid-rows-1 lg:gap-10">
              {/* Chat with TARS */}
              <div className="flex min-h-0 flex-col border border-[var(--line)] bg-[#050c14] lg:col-span-6">
                <div className="flex shrink-0 items-baseline justify-between border-b border-[var(--line)] px-4 py-2.5 font-mono text-[11px]">
                  <span className="text-[var(--fg)]">TARS</span>
                  <span className="text-[var(--faint)]">nova-shop</span>
                </div>
                <div
                  className="flex min-h-0 flex-1 flex-col justify-end gap-4 overflow-hidden px-4 py-4"
                  style={{ maskImage: 'linear-gradient(to bottom, transparent 0, black 56px)' }}
                >
                  {visible.map(({ m, key }) => (
                    <motion.div
                      key={key}
                      layout="position"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className={cn('max-w-[88%] shrink-0', m.fromUser ? 'self-end text-right' : 'self-start')}
                    >
                      <div className="font-mono text-[11px]" style={{ color: m.color }}>
                        {m.speaker[lang]}
                      </div>
                      <p
                        className={cn(
                          'mt-1 text-[14px] leading-relaxed text-[var(--fg)]',
                          m.fromUser ? 'border-r-2 pr-3' : 'border-l-2 pl-3'
                        )}
                        style={{ borderColor: m.color }}
                      >
                        {m.text[lang]}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* What this turn produced */}
              <motion.div
                key={`${step.id}-${lang}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="flex min-h-0 flex-col gap-4 overflow-hidden lg:col-span-6 lg:gap-6"
              >
                <div>
                  <div className="flex items-baseline justify-between font-mono text-[11px]">
                    <span style={{ color: step.color }}>{step.navLabel}</span>
                    <span className="text-[var(--faint)]">{step.model}</span>
                  </div>
                  <h3 className="mt-2 font-[var(--font-display)] text-lg leading-snug font-semibold sm:text-2xl">
                    {step.title[lang]}
                  </h3>
                  <p className="mt-2 hidden text-[14px] leading-relaxed text-[var(--dim)] sm:block">
                    {step.summary[lang]}
                  </p>
                </div>

                <div className="border-l pl-3 font-mono text-[11.5px] leading-relaxed" style={{ borderColor: step.color }}>
                  <div className="text-[var(--dim)]">{step.artifactTitle}</div>
                  {step.artifactLines[lang].map((line) => (
                    <div key={line} className="truncate text-[var(--fg)]">
                      {line}
                    </div>
                  ))}
                </div>

                <MiniKanban step={step} lang={lang} />

                <div className="hidden sm:block">
                  <FolderList stepIdx={stepIdx} lang={lang} />
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
