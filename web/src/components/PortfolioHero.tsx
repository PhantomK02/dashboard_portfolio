import { useRef } from 'react';
import { motion, useScroll } from 'motion/react';
import type { Lang } from '../data/caseContent';
import { PROFILE } from '../data/profile';
import { CosmosBackdrop } from './CosmosBackdrop';

/** A text link in the site's style: mono, underlined with a thin line. */
export function LineLink({ href, children, external = true }: { href: string; children: React.ReactNode; external?: boolean }) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      className="font-mono text-[13px] text-[var(--fg)] underline decoration-[var(--line)] underline-offset-[7px] transition-colors hover:text-[var(--teal)] hover:decoration-[var(--teal)]"
    >
      {children}
    </a>
  );
}

/**
 * Portfolio opening: who the author is, in one screen, and an index of the
 * page so a recruiter can jump straight to what they came for.
 */
export function PortfolioHero({ lang }: { lang: Lang }) {
  const t = (es: string, en: string) => (lang === 'es' ? es : en);
  const sectionRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });

  const index = [
    {
      href: '#tars',
      name: 'TARS',
      line: t('El asistente con el que hablas, por voz o por texto.', 'The assistant you talk to, by voice or text.'),
    },
    {
      href: '#case',
      name: 'CASE',
      line: t('El equipo de nueve agentes que desarrolla dentro de TARS.', 'The nine-agent team that builds software inside TARS.'),
    },
    {
      href: '#projects',
      name: t('Proyectos', 'Projects'),
      line: t('Qué construí, con qué stack y dónde está el código.', 'What I built, with which stack, and where the code is.'),
    },
    {
      href: '#contact',
      name: t('Contacto', 'Contact'),
      line: t('Email, LinkedIn y GitHub.', 'Email, LinkedIn and GitHub.'),
    },
  ];

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-label={PROFILE.name}
      onPointerMove={(e) => {
        pointerRef.current = {
          x: (e.clientX / window.innerWidth - 0.5) * 2,
          y: (e.clientY / window.innerHeight - 0.5) * 2,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      className="relative overflow-hidden border-b border-[var(--line)]"
    >
      <CosmosBackdrop pointerRef={pointerRef} scroll={scrollYProgress} className="absolute inset-0" />
      {/* Keeps the text readable over the sky and blends the bottom into the page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 30% 26% at 76% 57%, rgba(3,7,13,0.5) 0%, rgba(3,7,13,0) 100%), linear-gradient(90deg, rgba(3,7,13,0.62) 0%, rgba(3,7,13,0.32) 45%, rgba(3,7,13,0) 70%), linear-gradient(180deg, rgba(3,7,13,0) 70%, rgba(3,7,13,0.9) 100%)',
        }}
      />
      <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-7xl grid-cols-1 content-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7"
        >
          <p className="font-mono text-[13px] tracking-[0.08em] text-[var(--dim)]">
            {PROFILE.role[lang]} · {PROFILE.location[lang]}
          </p>
          <h1 className="mt-5 font-[var(--font-display)] text-[clamp(44px,7.4vw,96px)] leading-[0.98] font-semibold tracking-tight text-[var(--fg)]">
            {PROFILE.name}
          </h1>
          <p className="mt-7 max-w-[44ch] text-[clamp(17px,1.6vw,20px)] leading-relaxed text-[var(--fg)]/85">
            {t(
              'Construyo sistemas de agentes de IA que trabajan con límites claros y se revisan entre ellos. Mi proyecto principal es TARS, un asistente local, junto a CASE, el equipo de agentes que programa dentro de él.',
              'I build AI agent systems that work within clear limits and check each other. My main project is TARS, a local assistant, together with CASE, the team of agents that writes code inside it.'
            )}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <LineLink href={PROFILE.github}>GitHub</LineLink>
            {PROFILE.linkedin && <LineLink href={PROFILE.linkedin}>LinkedIn</LineLink>}
            <LineLink href={`mailto:${PROFILE.email}`} external={false}>
              {PROFILE.email}
            </LineLink>
          </div>
        </motion.div>

        <motion.nav
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.25 }}
          aria-label={t('En esta página', 'On this page')}
          className="self-end lg:col-span-5"
        >
          <p className="mb-3 text-[13px] text-[var(--dim)]">{t('En esta página', 'On this page')}</p>
          <ul className="border-t border-[var(--line)]">
            {index.map((item) => (
              <li key={item.href} className="border-b border-[var(--line)]">
                <a
                  href={item.href}
                  className="group grid grid-cols-[7.5rem_1fr] items-baseline gap-4 py-4 transition-colors"
                >
                  <span className="font-[var(--font-display)] text-[19px] font-medium text-[var(--fg)] transition-colors group-hover:text-[var(--teal)]">
                    {item.name}
                  </span>
                  <span className="text-[14px] leading-snug text-[var(--dim)] transition-colors group-hover:text-[var(--fg)]">
                    {item.line}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </motion.nav>
      </div>
    </section>
  );
}
