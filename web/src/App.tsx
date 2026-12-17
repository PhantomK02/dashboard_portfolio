import { useState } from 'react';
import { useMotionValue } from 'motion/react';
import { AgentsOrbit } from './components/AgentsOrbit';
import { ChromeBackdrop } from './components/ChromeBackdrop';
import { HeroDive } from './components/HeroDive';
import { InstallGuide } from './components/InstallGuide';
import { RulesVisual } from './components/RulesVisual';
import { ScrollyDemo } from './components/ScrollyDemo';
import { cn } from './components/ui/Primitives';
import { REPO_URL, type Lang } from './data/caseContent';

export function App() {
  const [lang, setLang] = useState<Lang>('es');
  const heroProgress = useMotionValue(0);
  const t = (es: string, en: string) => (lang === 'es' ? es : en);

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--fg)] selection:bg-[var(--teal)] selection:text-[var(--bg)]">
      <ChromeBackdrop heroProgress={heroProgress} />
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#" className="font-brand text-[18px] font-light tracking-[0.2em]">
            CASE
          </a>

          <nav className="hidden items-center gap-7 text-[13px] text-[var(--dim)] md:flex">
            <a href="#demo" className="transition-colors hover:text-[var(--fg)]">
              {t('Ejemplo', 'Example')}
            </a>
            <a href="#agents" className="transition-colors hover:text-[var(--fg)]">
              {t('Agentes', 'Agents')}
            </a>
            <a href="#rules" className="transition-colors hover:text-[var(--fg)]">
              {t('Reglas', 'Rules')}
            </a>
            <a href="#install" className="transition-colors hover:text-[var(--fg)]">
              {t('Montaje', 'Setup')}
            </a>
          </nav>

          <div className="flex items-center gap-6 font-mono text-[12px]">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--dim)] underline decoration-[var(--line)] underline-offset-[6px] transition-colors hover:text-[var(--fg)]"
          >
            GitHub
          </a>
          <div role="group" aria-label="Language" className="flex items-center gap-3">
            {(['es', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                className={cn(
                  'cursor-pointer uppercase transition-colors',
                  lang === code
                    ? 'text-[var(--fg)] underline decoration-[var(--teal)] underline-offset-[6px]'
                    : 'text-[var(--faint)] hover:text-[var(--dim)]'
                )}
              >
                {code}
              </button>
            ))}
          </div>
          </div>
        </div>
      </header>

      <div className="relative z-[1]">
      <HeroDive lang={lang} progress={heroProgress} />

      {/* Worked example: a TARS chat that fills up with scroll */}
      <ScrollyDemo lang={lang} />

      {/* The nine agents */}
      <AgentsOrbit lang={lang} />

      {/* Rules, as diagrams */}
      <RulesVisual lang={lang} />

      {/* Setup guide */}
      <InstallGuide lang={lang} />

      <footer className="mt-16 border-t border-[var(--line)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-10 text-[13px] leading-relaxed text-[var(--dim)] sm:px-6 lg:grid-cols-12 lg:px-8">
          <p className="lg:col-span-7">
            <span className="font-brand font-light tracking-[0.2em] text-[var(--fg)]">CASE</span>{' '}
            {t(
              'es código abierto, con licencia MIT. Esta web se ha hecho como un proyecto de CASE más: su tarea, su diario y su QA viven en un vault, como los de cualquier otro proyecto.',
              'is open source, under the MIT licence. This site was built as one more CASE project: its task, its journal and its QA live in a vault, like any other project’s.'
            )}
          </p>
          <div className="flex items-start justify-between gap-6 font-mono text-[12px] lg:col-span-5 lg:justify-end">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--fg)] underline decoration-[var(--teal)] underline-offset-[6px] transition-colors hover:text-[var(--teal)]"
            >
              github.com/PhantomK02/case
            </a>
            <span className="text-[var(--faint)]">2026</span>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
