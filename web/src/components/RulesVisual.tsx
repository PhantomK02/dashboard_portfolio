import { useRef, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { CASE_AGENTS, type Lang } from '../data/caseContent';
import { cn } from './ui/Primitives';

type Text = { es: string; en: string };

/* ---------------------------------------------------------------------------
 * Model-family marks, drawn here as simple SVGs: they only say which family
 * does each job.
 * ------------------------------------------------------------------------- */

const CLAUDE_COLOR = '#d97757';

function ClaudeMark({ size = 24 }: { size?: number }) {
  const rays = [0.92, 0.78, 0.98, 0.84, 0.95, 0.8, 0.9, 0.76, 0.97, 0.82, 0.93, 0.79];
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" aria-label="Claude" role="img">
      {rays.map((len, i) => (
        <rect
          key={i}
          x={-1.05}
          y={-11 * len}
          width={2.1}
          height={11 * len - 1.4}
          rx={1.05}
          fill={CLAUDE_COLOR}
          transform={`rotate(${i * 30 + (i % 2) * 4})`}
        />
      ))}
    </svg>
  );
}

function GeminiMark({ size = 24 }: { size?: number }) {
  const id = 'gemini-grad';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Gemini" role="img">
      <defs>
        <linearGradient id={id} x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4285f4" />
          <stop offset="0.55" stopColor="#9b72cb" />
          <stop offset="1" stopColor="#d96570" />
        </linearGradient>
      </defs>
      <path d="M12 0C12 6.6 17.4 12 24 12C17.4 12 12 17.4 12 24C12 17.4 6.6 12 0 12C6.6 12 12 6.6 12 0Z" fill={`url(#${id})`} />
    </svg>
  );
}

/** An SVG mark placed at (x, y), centred. */
function MarkAt({ kind, x, y, size = 30 }: { kind: 'claude' | 'gemini'; x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2})`}>
      {kind === 'claude' ? <ClaudeMark size={size} /> : <GeminiMark size={size} />}
    </g>
  );
}

/** Starts a looping animation only while it is on screen, and never if the user prefers less motion. */
function useLoop() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-10% 0px' });
  const reduce = useReducedMotion();
  return { ref, play: inView && !reduce, reduce: !!reduce };
}

const MONO = 'Cascadia Mono, Consolas, ui-monospace, monospace';
const SANS = 'Inter Variable, Inter, system-ui, sans-serif';

/* ---------------------------------------------------------------------------
 * 1. Blind spots: same model vs another family.
 * ------------------------------------------------------------------------- */

function BlindSpots({ lang }: { lang: Lang }) {
  const { ref, play, reduce } = useLoop();
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  const loop = { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div ref={ref}>
      <svg viewBox="0 0 760 300" className="h-auto w-full" role="img" aria-label={t('Puntos ciegos', 'Blind spots')}>
        {/* Same model */}
        <text x={180} y={22} textAnchor="middle" fill="#8ca8ac" fontSize={17} fontFamily={MONO}>
          {t('mismo modelo', 'same model')}
        </text>
        <MarkAt kind="claude" x={130} y={62} />
        <MarkAt kind="claude" x={230} y={62} />
        <text x={130} y={96} textAnchor="middle" fill="#557075" fontSize={15} fontFamily={SANS}>
          {t('escribe', 'writes')}
        </text>
        <text x={230} y={96} textAnchor="middle" fill="#557075" fontSize={15} fontFamily={SANS}>
          {t('revisa', 'reviews')}
        </text>
        <circle cx={168} cy={180} r={66} fill="rgba(217,119,87,0.08)" stroke={CLAUDE_COLOR} strokeOpacity={0.7} />
        <circle cx={192} cy={180} r={66} fill="rgba(217,119,87,0.08)" stroke={CLAUDE_COLOR} strokeOpacity={0.7} strokeDasharray="4 4" />
        <motion.circle
          cx={180}
          cy={184}
          r={6}
          fill="#ff6470"
          animate={play ? { opacity: [1, 0.35, 1] } : undefined}
          transition={loop}
        />
        <text x={180} y={278} textAnchor="middle" fill="#ff6470" fontSize={18} fontFamily={SANS} fontWeight={600}>
          {t('el error pasa', 'the error gets through')}
        </text>

        <line x1={380} y1={30} x2={380} y2={280} stroke="rgba(180,235,235,0.13)" />

        {/* Another family */}
        <text x={580} y={22} textAnchor="middle" fill="#8ca8ac" fontSize={17} fontFamily={MONO}>
          {t('otra familia', 'another family')}
        </text>
        <MarkAt kind="claude" x={520} y={62} />
        <MarkAt kind="gemini" x={640} y={62} />
        <text x={520} y={96} textAnchor="middle" fill="#557075" fontSize={15} fontFamily={SANS}>
          {t('escribe', 'writes')}
        </text>
        <text x={640} y={96} textAnchor="middle" fill="#557075" fontSize={15} fontFamily={SANS}>
          {t('revisa', 'reviews')}
        </text>
        <circle cx={530} cy={180} r={66} fill="rgba(217,119,87,0.08)" stroke={CLAUDE_COLOR} strokeOpacity={0.7} />
        <circle cx={650} cy={180} r={66} fill="rgba(110,130,240,0.08)" stroke="#8a8ff0" strokeOpacity={0.75} strokeDasharray="4 4" />
        <circle cx={500} cy={184} r={6} fill="#ff6470" />
        <motion.circle
          cx={500}
          cy={184}
          r={15}
          fill="none"
          stroke="#5ee3a1"
          strokeWidth={2}
          initial={false}
          animate={play ? { pathLength: [0, 1, 1, 0], opacity: [0, 1, 1, 0] } : { pathLength: 1, opacity: reduce ? 1 : 0 }}
          transition={{ ...loop, times: [0, 0.35, 0.85, 1] }}
        />
        <text x={580} y={278} textAnchor="middle" fill="#5ee3a1" fontSize={18} fontFamily={SANS} fontWeight={600}>
          {t('Gemini lo encuentra', 'Gemini finds it')}
        </text>

        <text x={380} y={298} textAnchor="middle" fill="#557075" fontSize={14} fontFamily={MONO}>
          {t('círculos = puntos ciegos', 'circles = blind spots')}
        </text>
      </svg>

      {/* Who checks whom, in CASE */}
      <div className="mt-6 space-y-3 border-t border-[var(--line)] pt-5 font-mono text-[12px] sm:text-[13px]">
        {([
          { a: 'researcher', b: 'refuter', by: 'claude', note: t('antes de escribir código', 'before any code exists') },
          { a: 'developer', b: 'code-reviewer', by: 'claude', note: t('solo el diff y los tests', 'only the diff and the tests') },
          { a: 'optimizer', b: 'refuter', by: 'claude', note: t('cada cálculo de ROI', 'every ROI calculation') },
          { a: 'red-team', b: 'refuter', by: 'gemini', note: t('los hallazgos sin PoC', 'findings with no PoC') },
        ] as const).map((row) => (
          <div key={row.a} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-2 text-[var(--fg)]">
              {row.by === 'claude' ? <ClaudeMark size={16} /> : <GeminiMark size={16} />} {row.a}
            </span>
            <FlowArrow />
            <span className="inline-flex items-center gap-2 text-[var(--fg)]">
              {row.by === 'claude' ? <GeminiMark size={16} /> : <ClaudeMark size={16} />} {row.b}
            </span>
            <span className="text-[var(--faint)]">{row.note}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowArrow() {
  return (
    <svg width="30" height="10" viewBox="0 0 30 10" aria-hidden className="shrink-0">
      <line x1="0" y1="5" x2="28" y2="5" stroke="rgba(180,235,235,0.4)" />
      <path d="M24 1.5 L28.5 5 L24 8.5" fill="none" stroke="rgba(180,235,235,0.4)" />
    </svg>
  );
}

/* ---------------------------------------------------------------------------
 * 2. Permissions matrix.
 * ------------------------------------------------------------------------- */

const MATRIX_COLS: Text[] = [
  { es: 'tareas', en: 'tasks' },
  { es: 'código', en: 'code' },
  { es: 'tests', en: 'tests' },
  { es: 'git', en: 'git' },
  { es: 'revisar', en: 'review' },
];

const MATRIX_ROWS: { id: string; allowed: number[] }[] = [
  { id: 'pm', allowed: [0] },
  { id: 'developer', allowed: [1, 2] },
  { id: 'code-reviewer', allowed: [4] },
  { id: 'git-manager', allowed: [3] },
];

function Permissions({ lang }: { lang: Lang }) {
  const { ref, play, reduce } = useLoop();
  return (
    <div ref={ref} className="overflow-x-auto">
      <table className="w-full border-collapse font-mono text-[11px] sm:text-[12px]">
        <thead>
          <tr>
            <th className="w-[32%]" />
            {MATRIX_COLS.map((c) => (
              <th key={c.en} className="pb-3 text-center font-normal text-[var(--dim)]">
                {c[lang]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MATRIX_ROWS.map((row, r) => {
            const agent = CASE_AGENTS.find((a) => a.id === row.id)!;
            return (
              <tr key={row.id} className="border-t border-[var(--line)]">
                <td className="py-3.5 pr-3 whitespace-nowrap" style={{ color: agent.color }}>
                  {agent.label}
                </td>
                {MATRIX_COLS.map((_, c) => {
                  const ok = row.allowed.includes(c);
                  return (
                    <td key={c} className="py-3.5 text-center">
                      <motion.span
                        className="inline-flex"
                        initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                        animate={play || reduce ? { opacity: 1, scale: 1 } : undefined}
                        transition={{ delay: 0.15 + r * 0.18 + c * 0.05, duration: 0.3 }}
                      >
                        {ok ? (
                          <span className="block h-3 w-3" style={{ background: agent.color }} aria-label="sí" />
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 12 12" aria-label="no">
                            <path d="M2 2 L10 10 M10 2 L2 10" stroke="#ff6470" strokeOpacity={0.55} strokeWidth={1.4} />
                          </svg>
                        )}
                      </motion.span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-4 font-mono text-[12px] text-[var(--teal)]">
        developer: git commit <span className="text-[var(--faint)]">→</span>{' '}
        <span className="text-[var(--danger)]">{lang === 'es' ? 'denegado' : 'denied'}</span>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 3. One session, one project: the guard stops the reach into another one.
 * ------------------------------------------------------------------------- */

function folder(x: number, y: number, w: number, h: number) {
  return `M${x} ${y} h${w * 0.34} l9 11 H${x + w} V${y + h} H${x} Z`;
}

function Lock({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth={1.4}>
      <path d="M3 7 V4.5 a3.5 3.5 0 0 1 7 0 V7" />
      <rect x={1} y={7} width={11} height={8} rx={1.5} />
    </g>
  );
}

function Isolation({ lang }: { lang: Lang }) {
  const { ref, play, reduce } = useLoop();
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  const loop = { duration: 3.6, repeat: Infinity, ease: 'easeInOut' as const, times: [0, 0.4, 0.75, 1] };
  return (
    <div ref={ref}>
      <svg viewBox="0 0 720 230" className="h-auto w-full" role="img" aria-label={t('Aislamiento', 'Isolation')}>
        {/* The session's project */}
        <path d={folder(30, 50, 230, 150)} fill="rgba(72,229,212,0.06)" stroke="#48e5d4" />
        <text x={50} y={90} fill="#eaf4f5" fontSize={19} fontFamily={MONO}>
          shop/
        </text>
        <circle cx={56} cy={124} r={5} fill="#48e5d4" />
        <text x={70} y={128} fill="#b4f5ee" fontSize={16} fontFamily={SANS}>
          {t('tu sesión', 'your session')}
        </text>
        <Lock x={50} y={156} color="#f5b14c" />
        <text x={72} y={168} fill="#8ca8ac" fontSize={16} fontFamily={MONO}>
          .env
        </text>

        {/* The guard */}
        <line x1={330} y1={30} x2={330} y2={214} stroke="#ff6470" strokeDasharray="5 5" strokeOpacity={0.8} />
        <text x={330} y={22} textAnchor="middle" fill="#ff6470" fontSize={15} fontFamily={MONO}>
          case_guard
        </text>

        {/* Other projects */}
        <path d={folder(380, 50, 140, 150)} fill="rgba(180,235,235,0.03)" stroke="rgba(180,235,235,0.25)" />
        <text x={398} y={90} fill="#8ca8ac" fontSize={18} fontFamily={MONO}>
          blog/
        </text>
        <path d={folder(550, 50, 140, 150)} fill="rgba(180,235,235,0.03)" stroke="rgba(180,235,235,0.25)" />
        <text x={568} y={90} fill="#8ca8ac" fontSize={18} fontFamily={MONO}>
          {t('cliente/', 'client/')}
        </text>

        {/* A read that tries to cross */}
        <motion.line
          x1={240}
          y1={124}
          y2={124}
          stroke="#b4f5ee"
          strokeWidth={1.5}
          strokeDasharray="3 4"
          initial={false}
          animate={play ? { x2: [240, 324, 324, 240] } : { x2: reduce ? 324 : 240 }}
          transition={loop}
        />
        <motion.g
          initial={false}
          animate={play ? { opacity: [0, 0, 1, 0] } : { opacity: reduce ? 1 : 0 }}
          transition={loop}
        >
          <path d="M316 116 L332 132 M332 116 L316 132" stroke="#ff6470" strokeWidth={2.2} />
          <text x={340} y={160} textAnchor="start" fill="#ff6470" fontSize={16} fontFamily={SANS} fontWeight={600}>
            {t('bloqueado', 'blocked')}
          </text>
        </motion.g>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 4. Only you close a task: agents can take it to review, never to done.
 * ------------------------------------------------------------------------- */

function OnlyYou({ lang }: { lang: Lang }) {
  const { ref, play, reduce } = useLoop();
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  const times = [0, 0.14, 0.3, 0.55, 0.75, 0.92, 1];
  const loop = { duration: 7, repeat: Infinity, ease: 'easeInOut' as const, times };
  const cols = [
    { x: 20, label: t('en curso', 'in progress') },
    { x: 260, label: 'review' },
    { x: 500, label: 'done' },
  ];
  const cardX = [40, 40, 280, 280, 520, 520, 40];

  return (
    <div ref={ref}>
      <svg viewBox="0 0 720 210" className="h-auto w-full" role="img" aria-label={t('Solo tú cierras', 'Only you close')}>
        {cols.map((c) => (
          <g key={c.label}>
            <text x={c.x + 20} y={22} fill="#8ca8ac" fontSize={16} fontFamily={MONO}>
              {c.label}
            </text>
            <line x1={c.x} y1={34} x2={c.x + 200} y2={34} stroke="rgba(180,235,235,0.2)" />
          </g>
        ))}
        {/* The gate before done */}
        <line x1={480} y1={44} x2={480} y2={190} stroke="#f5b14c" strokeDasharray="4 5" strokeOpacity={0.7} />
        <Lock x={473} y={190} color="#f5b14c" />

        {/* The card */}
        <motion.g
          initial={false}
          animate={play ? { x: cardX } : { x: reduce ? 520 : 40 }}
          transition={loop}
        >
          <rect x={0} y={70} width={160} height={58} fill="#050c14" stroke="#48e5d4" strokeOpacity={0.7} />
          <text x={14} y={94} fill="#eaf4f5" fontSize={16} fontFamily={MONO}>
            SHOP-014
          </text>
          <text x={14} y={114} fill="#8ca8ac" fontSize={16} fontFamily={SANS}>
            Apple Pay
          </text>
        </motion.g>

        {/* An agent takes it to review */}
        <motion.g
          initial={false}
          animate={play ? { opacity: [1, 1, 1, 0, 0, 0, 1], x: [0, 0, 240, 240, 240, 240, 0] } : { opacity: reduce ? 0 : 1 }}
          transition={loop}
        >
          <MarkAt kind="claude" x={186} y={150} size={20} />
          <text x={202} y={155} fill="#8ca8ac" fontSize={15} fontFamily={SANS}>
            {t('agente', 'agent')}
          </text>
        </motion.g>

        {/* You take it to done */}
        <motion.g
          initial={false}
          animate={
            play
              ? { opacity: [0, 0, 0, 1, 1, 0, 0], x: [280, 280, 280, 280, 520, 520, 280] }
              : { opacity: reduce ? 1 : 0, x: 520 }
          }
          transition={loop}
        >
          <path d="M130 104 L130 128 L136 122 L140 131 L143 130 L139 121 L147 121 Z" fill="#eaf4f5" />
          <text x={150} y={142} fill="#eaf4f5" fontSize={16} fontFamily={SANS} fontWeight={600}>
            {t('tú', 'you')}
          </text>
        </motion.g>
      </svg>
      <p className="mt-2 font-mono text-[12px] text-[var(--dim)]">
        tasks/SHOP-014-apple-pay.md <span className="text-[var(--faint)]">status:</span>{' '}
        <span className="text-[var(--teal)]">review</span> <span className="text-[var(--faint)]">→</span>{' '}
        <span className="text-[var(--ok)]">done</span>{' '}
        <span className="text-[var(--faint)]">({t('solo tú', 'only you')})</span>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * The section.
 * ------------------------------------------------------------------------- */

function Rule({ title, caption, children, wide }: { title: string; caption: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-6 py-12 lg:grid-cols-12 lg:gap-10">
      <div className={cn(wide ? 'lg:col-span-3' : 'lg:col-span-4')}>
        <h3 className="font-[var(--font-display)] text-xl leading-snug font-semibold sm:text-2xl">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">{caption}</p>
      </div>
      <div className={cn('min-w-0', wide ? 'lg:col-span-9' : 'lg:col-span-8')}>{children}</div>
    </div>
  );
}

export function RulesVisual({ lang }: { lang: Lang }) {
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  return (
    <section id="rules" className="mx-auto max-w-7xl px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--line)] pb-8">
        <h2 className="max-w-3xl font-[var(--font-display)] text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
          {t(
            'Si el mismo modelo escribe y revisa, repite sus propios errores',
            'If the same model writes and reviews, it repeats its own mistakes'
          )}
        </h2>
        <p className="mt-3 text-[15px] text-[var(--dim)]">
          {t('Cuatro reglas que CASE hace cumplir.', 'Four rules CASE enforces.')}
        </p>
      </div>

      <div className="divide-y divide-[var(--line)]">
        <Rule
          wide
          title={t('Revisa otra familia de modelo', 'Another model family reviews')}
          caption={t('Quien escribe y quien lo comprueba son siempre de familias distintas: Claude y Gemini.', 'Whoever writes and whoever checks are always from different families: Claude and Gemini.')}
        >
          <BlindSpots lang={lang} />
        </Rule>
        <Rule
          title={t('Cada agente tiene prohibiciones', 'Every agent has things it cannot do')}
          caption={t('Lo que no le toca, no puede hacerlo.', 'What is not its job, it cannot do.')}
        >
          <Permissions lang={lang} />
        </Rule>
        <Rule
          title={t('Una sesión, un proyecto', 'One session, one project')}
          caption={t('Un hook corta cualquier acceso fuera de él.', 'A hook cuts any access outside it.')}
        >
          <Isolation lang={lang} />
        </Rule>
        <Rule
          title={t('Solo tú cierras una tarea', 'Only you close a task')}
          caption={t('Los agentes la llevan a review. A done, tú.', 'Agents take it to review. You take it to done.')}
        >
          <OnlyYou lang={lang} />
        </Rule>
      </div>
    </section>
  );
}
