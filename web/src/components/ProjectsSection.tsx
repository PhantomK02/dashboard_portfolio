import type { Lang } from '../data/caseContent';
import { PROJECTS, type Project } from '../data/projects';
import { LineLink } from './PortfolioHero';

function ProjectRow({ project, lang }: { project: Project; lang: Lang }) {
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  return (
    <article className="grid grid-cols-1 gap-8 border-t border-[var(--line)] py-10 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4">
        <h3 className="font-[var(--font-display)] text-[clamp(28px,3vw,38px)] leading-tight font-semibold tracking-tight">
          {project.name}
        </h3>
        {project.featured && (
          <p className="mt-2 text-[13px] text-[var(--teal)]">{t('Proyecto principal', 'Main project')}</p>
        )}
        <div className="mt-6 flex flex-col items-start gap-3">
          {project.anchor && (
            <LineLink href={`#${project.anchor}`} external={false}>
              {t('Verlo en esta página', 'See it on this page')}
            </LineLink>
          )}
          {project.links.map((l) => (
            <LineLink key={l.href} href={l.href}>
              {l.label[lang]}
            </LineLink>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8">
        <p className="max-w-[62ch] text-[16px] leading-relaxed text-[var(--fg)]/90">{project.summary[lang]}</p>
        <ul className="mt-6 max-w-[62ch] space-y-3 border-l border-[var(--line)] pl-5">
          {project.built.map((b) => (
            <li key={b.en} className="text-[15px] leading-relaxed text-[var(--dim)]">
              {b[lang]}
            </li>
          ))}
        </ul>
        <p className="mt-6 font-mono text-[12px] leading-relaxed text-[var(--dim)]">{project.stack.join(' · ')}</p>
      </div>
    </article>
  );
}

/** Projects, rendered from data/projects.ts so a new one is a new entry there. */
export function ProjectsSection({ lang }: { lang: Lang }) {
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  return (
    <section id="projects" className="relative border-t border-[var(--line)]">
      <div className="mx-auto max-w-7xl px-4 pt-24 pb-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 pb-8 lg:grid-cols-12">
          <h2 className="font-[var(--font-display)] text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:col-span-7">
            {t('Proyectos', 'Projects')}
          </h2>
          <p className="text-[15px] leading-relaxed text-[var(--dim)] lg:col-span-5 lg:pt-2">
            {t(
              'Lo que he construido, con el código público. Esta lista irá creciendo.',
              'What I have built, with public code. This list will grow.'
            )}
          </p>
        </div>
        {PROJECTS.map((p) => (
          <ProjectRow key={p.id} project={p} lang={lang} />
        ))}
      </div>
    </section>
  );
}
