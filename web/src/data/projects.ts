// Portfolio projects. To add one, append an entry: the Projects section renders
// whatever is here, in order. `featured` projects get the wide layout and a
// link to their own block on the page (`anchor`).

import type { Lang } from './caseContent';

type Text = Record<Lang, string>;

export interface ProjectLink {
  label: Text;
  href: string;
}

export interface Project {
  id: string;
  name: string;
  featured?: boolean;
  /** Id of the section on this page that tells the project in depth. */
  anchor?: string;
  summary: Text;
  /** What the author built, one line each. */
  built: Text[];
  stack: string[];
  links: ProjectLink[];
}

export const PROJECTS: Project[] = [
  {
    id: 'tars-case',
    name: 'TARS + CASE',
    featured: true,
    anchor: 'tars',
    summary: {
      es: 'Un asistente local al que hablas por voz o por texto y que encarga cada trabajo al equipo de agentes adecuado. CASE es el equipo de desarrollo que trabaja dentro de TARS: nueve agentes con límites claros y revisiones cruzadas entre Claude y Gemini.',
      en: 'A local assistant you talk to by voice or text, which hands each job to the right team of agents. CASE is the development team working inside TARS: nine agents with clear limits and cross-checks between Claude and Gemini.',
    },
    built: [
      {
        es: 'Orquestador de agentes con Claude Agent SDK, backend Python (FastAPI + WebSocket) y HUD en React con núcleo 3D.',
        en: 'Agent orchestrator on the Claude Agent SDK, a Python backend (FastAPI + WebSocket) and a React HUD with a 3D core.',
      },
      {
        es: 'CASE: plugin de Claude Code con nueve agentes, memoria en Markdown local, hooks de seguridad y revisión cruzada con Gemini.',
        en: 'CASE: a Claude Code plugin with nine agents, local Markdown memory, safety hooks and cross-review with Gemini.',
      },
      {
        es: 'Esta web, hecha y gestionada como un proyecto más de CASE.',
        en: 'This site, built and managed as one more CASE project.',
      },
    ],
    stack: ['Claude Agent SDK', 'Python', 'FastAPI', 'WebSocket', 'React 19', 'three.js', 'Gemini'],
    links: [
      { label: { es: 'Repo de TARS', en: 'TARS repo' }, href: 'https://github.com/PhantomK02/tars_HUD' },
      { label: { es: 'Repo de CASE', en: 'CASE repo' }, href: 'https://github.com/PhantomK02/case' },
    ],
  },
];
