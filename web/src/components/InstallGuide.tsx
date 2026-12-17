import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { REPO_URL, type Lang } from '../data/caseContent';
import { cn } from './ui/Primitives';

type Text = { es: string; en: string };

interface Entry {
  /** Where it is typed: the shell, or Claude Code once the workspace is open. */
  where: 'shell' | 'claude';
  /** What the user types. Comments start with #. Never console output. */
  input: string;
  /** Working directory shown in the shell prompt after this entry. */
  cwd?: string;
  caption: Text;
}

// The commands, in order, as the CASE README gives them.
const ENTRIES: Entry[] = [
  {
    where: 'shell',
    input: '# Python 3.11+, git, Claude Code',
    caption: { es: 'Necesitas Python 3.11 o posterior, git y Claude Code.', en: 'You need Python 3.11 or later, git and Claude Code.' },
  },
  {
    where: 'shell',
    input: 'git clone https://github.com/PhantomK02/case.git CASE',
    caption: {
      es: 'Clona el motor: agentes, plantillas, scripts y el hook. No guarda datos de ningún proyecto.',
      en: 'Clone the engine: agents, templates, scripts and the hook. It holds no project data.',
    },
  },
  {
    where: 'shell',
    input: 'cd CASE',
    cwd: '~/CASE',
    caption: { es: 'Entra en la carpeta.', en: 'Step into the folder.' },
  },
  {
    where: 'shell',
    input: 'cp config.example.toml config.toml   # vaults, hub, shared folders',
    caption: {
      es: 'Copia la configuración y ajusta en ella dónde viven tus vaults, el hub y las carpetas compartidas.',
      en: 'Copy the configuration and set in it where your vaults, the hub and the shared folders live.',
    },
  },
  {
    where: 'shell',
    input: 'python scripts/case.py setup',
    caption: {
      es: 'Instala el plugin case. Queda desactivado salvo en los workspaces de CASE.',
      en: 'Installs the case plugin. It stays disabled except in CASE workspaces.',
    },
  },
  {
    where: 'shell',
    input: 'python scripts/case.py project new shop --vault personal --name "Shop" --prefix SHOP',
    caption: {
      es: 'Crea un proyecto en tu vault personal: una carpeta propia, separada del código, con su project.md, tareas, investigación y diario.',
      en: 'Creates a project in your personal vault: its own folder, apart from the code, with its project.md, tasks, research and journal.',
    },
  },
  {
    where: 'shell',
    input: 'python scripts/case.py sync',
    caption: {
      es: 'Escribe el CLAUDE.md y el .claude/settings.json del proyecto: sus repos, el plugin y el hook.',
      en: 'Writes the project’s CLAUDE.md and .claude/settings.json: its repos, the plugin and the hook.',
    },
  },
  {
    where: 'shell',
    input: 'python scripts/case.py trust --project shop --yes',
    caption: { es: 'Marca el workspace como de confianza en Claude Code.', en: 'Marks the workspace as trusted in Claude Code.' },
  },
  {
    where: 'shell',
    input: 'python scripts/case.py workspace --project shop',
    caption: {
      es: 'Añade los repos del proyecto a su project.toml, repite sync y pide la carpeta del workspace.',
      en: 'Add the project’s repos to its project.toml, run sync again and ask for the workspace folder.',
    },
  },
  {
    where: 'claude',
    input: '/case:pm load the context',
    caption: {
      es: 'Abre Claude Code en esa carpeta. PM carga el contexto del proyecto.',
      en: 'Open Claude Code in that folder. PM loads the project’s context.',
    },
  },
  {
    where: 'claude',
    input: '/case:pm create a task to <goal>',
    caption: { es: 'Pides una tarea y PM la escribe en tasks/.', en: 'You ask for a task and PM writes it in tasks/.' },
  },
  {
    where: 'claude',
    input: '/case:developer implement SHOP-001',
    caption: {
      es: 'Developer la implementa en el repo y ejecuta su verificación.',
      en: 'Developer implements it in the repo and runs its verification.',
    },
  },
  {
    where: 'claude',
    input: '/case:git-manager commit SHOP-001 and open the PR',
    caption: { es: 'Git Manager hace el commit y abre la pull request.', en: 'Git Manager commits and opens the pull request.' },
  },
];

const FIRST_CLAUDE = ENTRIES.findIndex((e) => e.where === 'claude');

interface TreeNode {
  name: string;
  depth: number;
  dir?: boolean;
  /** Index of the entry that makes it appear. */
  at: number;
}

const TREE: TreeNode[] = [
  { name: 'CASE', depth: 0, dir: true, at: 1 },
  { name: 'docs', depth: 1, dir: true, at: 1 },
  { name: 'hooks', depth: 1, dir: true, at: 1 },
  { name: 'plugin', depth: 1, dir: true, at: 1 },
  { name: 'scripts', depth: 1, dir: true, at: 1 },
  { name: 'templates', depth: 1, dir: true, at: 1 },
  { name: 'config.example.toml', depth: 1, at: 1 },
  { name: 'config.toml', depth: 1, at: 3 },
  { name: 'README.md', depth: 1, at: 1 },
  { name: 'case-vault-personal', depth: 0, dir: true, at: 5 },
  { name: 'projects', depth: 1, dir: true, at: 5 },
  { name: 'shop', depth: 2, dir: true, at: 5 },
  { name: '.claude', depth: 3, dir: true, at: 6 },
  { name: 'settings.json', depth: 4, at: 6 },
  { name: 'artifacts', depth: 3, dir: true, at: 5 },
  { name: 'journal', depth: 3, dir: true, at: 5 },
  { name: 'notes', depth: 3, dir: true, at: 5 },
  { name: 'research', depth: 3, dir: true, at: 5 },
  { name: 'tasks', depth: 3, dir: true, at: 5 },
  { name: 'SHOP-001-<goal>.md', depth: 4, at: 10 },
  { name: 'CLAUDE.md', depth: 3, at: 6 },
  { name: 'project.md', depth: 3, at: 5 },
  { name: 'project.toml', depth: 3, at: 5 },
];

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

interface ChatLine {
  from: 'user' | 'ai';
  text: Text;
}

// The alternative: someone asks their own AI assistant to do the setup. Text between backticks is shown as code.
const AI_CHAT: ChatLine[] = [
  {
    from: 'user',
    text: {
      es: 'Monta CASE en mi máquina. El repositorio es github.com/PhantomK02/case.',
      en: 'Set up CASE on my machine. The repository is github.com/PhantomK02/case.',
    },
  },
  {
    from: 'ai',
    text: {
      es: 'Primero compruebo que tienes Python 3.11 o posterior, git y Claude Code. Luego clono el repositorio en `CASE` y copio `config.example.toml` a `config.toml`.',
      en: 'First I check that you have Python 3.11 or later, git and Claude Code. Then I clone the repository into `CASE` and copy `config.example.toml` to `config.toml`.',
    },
  },
  {
    from: 'ai',
    text: {
      es: '¿Dónde quieres los vaults? Ahí vivirán tus proyectos, fuera de cualquier repositorio.',
      en: 'Where do you want the vaults? That is where your projects will live, outside any repository.',
    },
  },
  {
    from: 'user',
    text: {
      es: 'En ~/proyectos. Un vault personal y un proyecto shop con prefijo SHOP.',
      en: 'In ~/projects. A personal vault and a shop project with the SHOP prefix.',
    },
  },
  {
    from: 'ai',
    text: {
      es: 'Hecho con `case.py setup`, `project new shop`, `sync` y `trust`. Si añades los repos del proyecto a su `project.toml`, vuelvo a lanzar `sync`.',
      en: 'Done with `case.py setup`, `project new shop`, `sync` and `trust`. If you add the project’s repos to its `project.toml`, I will run `sync` again.',
    },
  },
  { from: 'user', text: { es: '¿Y ahora?', en: 'And now?' } },
  {
    from: 'ai',
    text: {
      es: 'Abre Claude Code en la carpeta que te da `case.py workspace --project shop` y escribe `/case:pm load the context`.',
      en: 'Open Claude Code in the folder that `case.py workspace --project shop` gives you and type `/case:pm load the context`.',
    },
  },
];

function WithCode({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) =>
        i % 2 === 1 ? (
          <code key={i} className="font-mono text-[0.9em] text-[var(--cyan)]">
            {part}
          </code>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

/** Plays AI_CHAT once `play` turns true: the assistant "writes" for a moment before each answer. */
function AiChat({ lang, play }: { lang: Lang; play: boolean }) {
  const [shown, setShown] = useState(0);
  const [writing, setWriting] = useState(false);
  const t = (es: string, en: string) => (lang === 'es' ? es : en);

  useEffect(() => {
    if (!play) {
      setShown(0);
      setWriting(false);
      return;
    }
    if (prefersReducedMotion()) {
      setShown(AI_CHAT.length);
      return;
    }
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      if (n >= AI_CHAT.length) {
        setWriting(false);
        return;
      }
      const line = AI_CHAT[n];
      if (line.from === 'ai') {
        setWriting(true);
        timer = setTimeout(() => {
          n += 1;
          setWriting(false);
          setShown(n);
          timer = setTimeout(next, 300);
        }, 500 + line.text.en.length * 4);
      } else {
        timer = setTimeout(() => {
          n += 1;
          setShown(n);
          timer = setTimeout(next, 250);
        }, 400);
      }
    };
    timer = setTimeout(next, 300);
    return () => clearTimeout(timer);
  }, [play]);

  return (
    <div
      data-chat={shown >= AI_CHAT.length ? 'done' : 'playing'}
      className="flex h-[620px] flex-col border border-[var(--line)] bg-[#050c14] sm:h-[580px]"
    >
      <div className="flex shrink-0 items-baseline justify-between border-b border-[var(--line)] px-4 py-2.5 font-mono text-[11px]">
        <span className="text-[var(--fg)]">{t('tu asistente', 'your assistant')}</span>
        <span className="text-[var(--faint)]">chat</span>
      </div>
      <div
        className="flex min-h-0 flex-1 flex-col justify-end gap-4 overflow-hidden px-4 py-4"
        style={{ maskImage: 'linear-gradient(to bottom, transparent 0, black 40px)' }}
      >
        {AI_CHAT.slice(0, shown).map((line, i) => (
          <motion.div
            key={i}
            layout="position"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={cn('max-w-[88%] shrink-0', line.from === 'user' ? 'self-end text-right' : 'self-start')}
          >
            <div className={cn('font-mono text-[11px]', line.from === 'user' ? 'text-[var(--fg)]' : 'text-[var(--teal)]')}>
              {line.from === 'user' ? t('Tú', 'You') : t('Asistente', 'Assistant')}
            </div>
            <p
              className={cn(
                'mt-1 text-[14px] leading-relaxed text-[var(--fg)]',
                line.from === 'user' ? 'border-r-2 border-[var(--fg)]/60 pr-3' : 'border-l-2 border-[var(--teal)] pl-3'
              )}
            >
              <WithCode text={line.text[lang]} />
            </p>
          </motion.div>
        ))}
        {writing && (
          <div className="shrink-0 self-start font-mono text-[11px] text-[var(--faint)]">
            {t('escribiendo…', 'writing…')}
          </div>
        )}
      </div>
    </div>
  );
}

function Window({ title, right, className, children }: { title: string; right?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('absolute flex flex-col overflow-hidden border border-[var(--line)] bg-[#03080e]', className)}>
      <div className="flex shrink-0 items-baseline justify-between gap-3 border-b border-[var(--line)] px-3 py-2 font-mono text-[11px]">
        <span className="text-[var(--dim)]">{title}</span>
        {right && <span className="truncate text-[var(--faint)]">{right}</span>}
      </div>
      {children}
    </div>
  );
}

function Typed({ text, chars, caret }: { text: string; chars: number; caret: boolean }) {
  const shown = text.slice(0, chars);
  const hash = shown.indexOf('#');
  return (
    <>
      {hash === -1 ? (
        <span className="text-[var(--fg)]">{shown}</span>
      ) : (
        <>
          <span className="text-[var(--fg)]">{shown.slice(0, hash)}</span>
          <span className="text-[var(--faint)]">{shown.slice(hash)}</span>
        </>
      )}
      {caret && <span className="caret ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] bg-[var(--teal)]" />}
    </>
  );
}

/**
 * Setup guide. A simulated desktop: a terminal types the README’s commands on
 * its own once the section is in view, a file explorer shows what each one creates, and finally Claude
 * Code opens in the project's folder.
 */
export function InstallGuide({ lang }: { lang: Lang }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [pos, setPos] = useState({ idx: 0, chars: 0 });
  const [started, setStarted] = useState(false);
  const [typed, setTyped] = useState(false);
  const [run, setRun] = useState(0);
  const t = (es: string, en: string) => (lang === 'es' ? es : en);

  // Starts on its own the first time the section comes into view.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The AI chat has its own start: whoever scrolls past the terminal still sees it play.
  const chatRef = useRef<HTMLDivElement>(null);
  const [chatStarted, setChatStarted] = useState(false);
  useEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setChatStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Copies the shell commands of the README, ready to paste.
  const [copied, setCopied] = useState(false);
  const copyCommands = () => {
    const text = ENTRIES.filter((e) => e.where === 'shell').map((e) => e.input).join('\n');
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      },
      () => setCopied(false)
    );
  };

  // Types every entry, one character at a time, with a pause between commands.
  useEffect(() => {
    if (!started) return;
    const last = ENTRIES.length - 1;
    if (prefersReducedMotion()) {
      setPos({ idx: last, chars: ENTRIES[last].input.length });
      setTyped(true);
      return;
    }
    let idx = 0;
    let chars = 0;
    let timer: ReturnType<typeof setTimeout>;
    setPos({ idx: 0, chars: 0 });
    setTyped(false);
    const tick = () => {
      const entry = ENTRIES[idx];
      if (chars < entry.input.length) {
        chars += 1;
        setPos({ idx, chars });
        timer = setTimeout(tick, entry.input.startsWith('#') ? 6 : 10 + Math.random() * 12);
      } else if (idx < last) {
        timer = setTimeout(
          () => {
            idx += 1;
            chars = 0;
            setPos({ idx, chars });
            tick();
          },
          idx === FIRST_CLAUDE - 1 ? 700 : 280
        );
      } else {
        setTyped(true);
      }
    };
    timer = setTimeout(tick, 300);
    return () => clearTimeout(timer);
  }, [started, run]);

  const typedUpTo = (i: number) => (i < pos.idx ? ENTRIES[i].input.length : i === pos.idx ? pos.chars : 0);

  // The shell's working directory before each entry.
  const cwdBefore = (i: number) => {
    let cwd = '~';
    for (let k = 0; k < i; k++) if (ENTRIES[k].cwd) cwd = ENTRIES[k].cwd!;
    return cwd;
  };

  const shellLines = ENTRIES.map((e, i) => ({ e, i })).filter(({ e, i }) => e.where === 'shell' && i <= pos.idx);
  const claudeLines = ENTRIES.map((e, i) => ({ e, i })).filter(({ e, i }) => e.where === 'claude' && i <= pos.idx);
  const claudeOpen = pos.idx >= FIRST_CLAUDE;
  const shellCwd = cwdBefore(Math.min(pos.idx + 1, FIRST_CLAUDE));
  const visibleTree = TREE.filter((n) => n.at <= pos.idx && (n.at < pos.idx || pos.chars === ENTRIES[pos.idx].input.length));

  // When the tree outgrows its window (small screens), keep the newest entries in view.
  const treeRef = useRef<HTMLUListElement>(null);
  const newestAt = visibleTree.reduce((acc, n) => Math.max(acc, n.at), -1);
  const lastFresh = visibleTree.reduce((acc, n, i) => (n.at === newestAt ? i : acc), -1);
  useEffect(() => {
    const ul = treeRef.current;
    if (!ul) return;
    const item = lastFresh >= 0 ? (ul.children[lastFresh] as HTMLElement | undefined) : undefined;
    ul.scrollTop = item ? Math.max(0, item.offsetTop - ul.offsetTop + item.offsetHeight - ul.clientHeight + 12) : 0;
  }, [lastFresh, visibleTree.length]);

  return (
    <section
      ref={sectionRef}
      id="install"
      data-state={!started ? 'idle' : !typed ? 'typing' : 'typed'}
      className="relative border-t border-[var(--line)]"
    >
      <div className="flex flex-col">
        <div className="mx-auto flex w-full max-w-7xl flex-col px-4 pt-20 pb-6 sm:px-6 lg:px-8">
          <div className="grid shrink-0 grid-cols-1 gap-2 lg:grid-cols-12 lg:gap-8">
            <h2 className="font-[var(--font-display)] text-[26px] leading-tight font-semibold tracking-tight sm:text-4xl lg:col-span-6">
              {t('Móntalo en tu máquina', 'Set it up on your machine')}
            </h2>
            <motion.p
              key={`${pos.idx}-${lang}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-[3em] text-[14px] leading-relaxed text-[var(--dim)] sm:text-[15px] lg:col-span-6 lg:pt-2"
            >
              {ENTRIES[pos.idx].caption[lang]}
            </motion.p>
          </div>

          {/* Simulated desktop */}
          <div
            className="relative mt-4 h-[640px] border border-[var(--line)] sm:h-[min(600px,76vh)] lg:mt-6"
            style={{
              backgroundColor: '#050b12',
              backgroundImage:
                'linear-gradient(rgba(180,235,235,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(180,235,235,0.035) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          >
            <Window
              title={t('terminal', 'terminal')}
              right={shellCwd}
              className="inset-x-3 top-3 bottom-[42%] sm:inset-x-auto sm:top-[5%] sm:bottom-[8%] sm:left-[3%] sm:w-[58%]"
            >
              <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden px-3 py-3 font-mono text-[11px] leading-[1.7] sm:text-[12.5px]">
                {shellLines.map(({ e, i }) => (
                  <div key={i} className="[overflow-wrap:anywhere]">
                    <span className="text-[var(--teal)]">{cwdBefore(i)} $ </span>
                    <Typed text={e.input} chars={typedUpTo(i)} caret={i === pos.idx} />
                  </div>
                ))}
              </div>
            </Window>

            <Window
              title={t('archivos', 'files')}
              className="inset-x-3 top-[61%] bottom-3 sm:inset-x-auto sm:top-[9%] sm:right-[3%] sm:bottom-[12%] sm:w-[33%]"
            >
              <ul ref={treeRef} className="min-h-0 flex-1 overflow-hidden px-3 py-3 font-mono text-[11px] leading-[1.65] sm:text-[12px]">
                {visibleTree.map((n) => {
                  const fresh = n.at === pos.idx;
                  return (
                    <motion.li
                      key={`${n.depth}-${n.name}`}
                      layout="position"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className={cn('truncate', fresh ? 'text-[var(--teal)]' : n.dir ? 'text-[var(--fg)]' : 'text-[var(--dim)]')}
                      style={{ paddingLeft: `${n.depth * 14}px` }}
                    >
                      {n.name}
                      {n.dir ? '/' : ''}
                    </motion.li>
                  );
                })}
                {visibleTree.length === 0 && (
                  <li className="text-[var(--faint)]">{t('nada todavía', 'nothing yet')}</li>
                )}
              </ul>
            </Window>

            {claudeOpen && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                <Window
                  title="Claude Code"
                  right="case-vault-personal/projects/shop"
                  className="inset-x-3 top-12 bottom-[42%] sm:inset-x-auto sm:top-[14%] sm:bottom-[4%] sm:left-[9%] sm:w-[54%]"
                >
                  <div className="flex min-h-0 flex-1 flex-col justify-end gap-2.5 overflow-hidden px-4 py-4 font-mono text-[11.5px] leading-[1.6] sm:text-[13px]">
                    {claudeLines.map(({ e, i }) => (
                      <div key={i} className="border-l border-[var(--line)] pl-3">
                        <span className="text-[var(--teal)]">&gt; </span>
                        <Typed text={e.input} chars={typedUpTo(i)} caret={i === pos.idx} />
                      </div>
                    ))}
                  </div>
                </Window>
              </motion.div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 font-mono text-[11px]">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <button
                type="button"
                onClick={copyCommands}
                className="cursor-pointer text-[var(--fg)] underline decoration-[var(--teal)] underline-offset-4 transition-colors hover:text-[var(--teal)]"
              >
                {copied ? t('Comandos copiados', 'Commands copied') : t('Copiar los comandos', 'Copy the commands')}
              </button>
              <a
                href={`${REPO_URL}#readme`}
                target="_blank"
                rel="noreferrer"
                className="text-[var(--dim)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:text-[var(--fg)]"
              >
                {t('Leer el README', 'Read the README')}
              </a>
            </div>
            <button
              type="button"
              disabled={!typed}
              onClick={() => setRun((r) => r + 1)}
              className="cursor-pointer text-[var(--dim)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:text-[var(--fg)] disabled:cursor-default disabled:opacity-0"
            >
              {t('Volver a reproducir', 'Play again')}
            </button>
          </div>

          {/* The alternative: plays the first time it comes into view */}
          <div ref={chatRef} className="mt-14 grid grid-cols-1 gap-6 pb-16 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              <h3 className="font-[var(--font-display)] text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                {t('O pásaselo a tu IA y que lo monte ella', 'Or hand it to your AI and let it set it up')}
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--dim)]">
                {t(
                  'Los pasos son los mismos. Un asistente con acceso a tu terminal puede seguir el README por ti y preguntarte solo lo que necesita decidir contigo: dónde viven tus vaults y cómo se llama el proyecto.',
                  'The steps are the same. An assistant with access to your terminal can follow the README for you and only ask what it needs you to decide: where your vaults live and what the project is called.'
                )}
              </p>
            </div>
            <div className="lg:col-span-7">
              <AiChat lang={lang} play={chatStarted} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
