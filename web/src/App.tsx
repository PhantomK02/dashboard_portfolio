import { useState } from 'react';
import { useMotionValue } from 'motion/react';
import { AgentsOrbit } from './components/AgentsOrbit';
import { ChromeBackdrop } from './components/ChromeBackdrop';
import { HeroDive } from './components/HeroDive';
import { InstallGuide } from './components/InstallGuide';
import { LineLink, PortfolioHero } from './components/PortfolioHero';
import { ProjectsSection } from './components/ProjectsSection';
import { RulesVisual } from './components/RulesVisual';
import { ScrollyDemo } from './components/ScrollyDemo';
import { TarsSection } from './components/TarsSection';
import { cn } from './components/ui/Primitives';
import { REPO_URL, type Lang } from './data/caseContent';
import { PROFILE } from './data/profile';

/** A quiet link to the next block, for visitors who want to skip ahead. */
function SkipTo({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
      <a
        href={href}
        className="font-mono text-[12px] text-[var(--faint)] underline decoration-[var(--line)] underline-offset-[6px] transition-colors hover:text-[var(--fg)]"
      >
        {children}
      </a>
    </div>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>('es');
  const heroProgress = useMotionValue(0);
  const t = (es: string, en: string) => (lang === 'es' ? es : en);

  const nav = [
    { href: '#tars', label: 'TARS' },
    { href: '#case', label: 'CASE' },
    { href: '#projects', label: t('Proyectos', 'Projects') },
    { href: '#contact', label: t('Contacto', 'Contact') },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--fg)] selection:bg-[var(--teal)] selection:text-[var(--bg)]">
      <ChromeBackdrop heroProgress={heroProgress} />
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="font-[var(--font-display)] text-[16px] font-medium tracking-tight whitespace-nowrap">
            {PROFILE.name}
          </a>

          <nav aria-label={t('Secciones', 'Sections')} className="hidden items-center gap-7 text-[13px] text-[var(--dim)] md:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="transition-colors hover:text-[var(--fg)]">
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-5 font-mono text-[12px]">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="hidden text-[var(--dim)] underline decoration-[var(--line)] underline-offset-[6px] transition-colors hover:text-[var(--fg)] sm:inline"
            >
              GitHub
            </a>
            {PROFILE.linkedin && (
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hidden text-[var(--dim)] underline decoration-[var(--line)] underline-offset-[6px] transition-colors hover:text-[var(--fg)] sm:inline"
              >
                LinkedIn
              </a>
            )}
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
        <PortfolioHero lang={lang} />

        {/* TARS: the assistant you talk to */}
        <TarsSection lang={lang} />

        {/* CASE: the team inside TARS */}
        <div id="case" className="scroll-mt-16">
          <HeroDive lang={lang} progress={heroProgress} />
          <SkipTo href="#agents">{t('Saltar el ejemplo e ir a los agentes', 'Skip the example and go to the agents')}</SkipTo>
          <ScrollyDemo lang={lang} />
          <AgentsOrbit lang={lang} />
          <RulesVisual lang={lang} />
          <InstallGuide lang={lang} />
        </div>

        <ProjectsSection lang={lang} />

        <footer id="contact" className="border-t border-[var(--line)] bg-[var(--bg)]/80">
          <div className="mx-auto max-w-7xl px-4 pt-24 pb-12 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="font-[var(--font-display)] text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
                  {t('Hablemos', "Let's talk")}
                </h2>
                <p className="mt-4 max-w-[48ch] text-[15px] leading-relaxed text-[var(--dim)]">
                  {t(
                    'Si buscas a alguien que diseñe y lleve a producción sistemas de agentes de IA, escríbeme.',
                    'If you are looking for someone to design and ship AI agent systems, write to me.'
                  )}
                </p>
              </div>
              <ul className="flex flex-col gap-4 lg:col-span-5 lg:pt-3">
                <li>
                  <LineLink href={`mailto:${PROFILE.email}`} external={false}>
                    {PROFILE.email}
                  </LineLink>
                </li>
                {PROFILE.linkedin && (
                  <li>
                    <LineLink href={PROFILE.linkedin}>linkedin.com/in/adrian-toronjo-jimeno</LineLink>
                  </li>
                )}
                <li>
                  <LineLink href={PROFILE.github}>github.com/PhantomK02</LineLink>
                </li>
              </ul>
            </div>

            <div className="mt-20 grid grid-cols-1 gap-4 border-t border-[var(--line)] pt-6 text-[13px] leading-relaxed text-[var(--dim)] lg:grid-cols-12">
              <p className="lg:col-span-8">
                {t(
                  'Esta web se construye y se gestiona con CASE, como un proyecto más: su tarea, su diario y su QA viven en un vault de Markdown. TARS y CASE son código abierto, con licencia MIT.',
                  'This site is built and managed with CASE, as one more project: its task, its journal and its QA live in a Markdown vault. TARS and CASE are open source, under the MIT licence.'
                )}{' '}
                <a href="./case/" className="underline decoration-[var(--line)] underline-offset-[5px] hover:text-[var(--dim)]">
                  {t('Ver la landing original de CASE', 'See the original CASE landing')}
                </a>
                {' · '}
                <a href={REPO_URL} target="_blank" rel="noreferrer" className="underline decoration-[var(--line)] underline-offset-[5px] hover:text-[var(--dim)]">
                  github.com/PhantomK02/case
                </a>
              </p>
              <p className="font-mono text-[12px] lg:col-span-4 lg:text-right">
                {PROFILE.name} · 2026
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
