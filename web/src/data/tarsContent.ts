// The TARS walkthrough: a simulated HUD that plays example orders step by step.
// Orders and their data are invented and labelled as examples; the names of
// systems, order states, core states and pipeline pieces come from the TARS
// code (github.com/PhantomK02/tars_HUD), as checked on 2026-12-17.

import type { Lang } from './caseContent';

type Text = Record<Lang, string>;

export const TARS_REPO_URL = 'https://github.com/PhantomK02/tars_HUD';

/** The four core states of the real HUD (frontend/src/lib/core.ts). */
export type HudCoreState = 'idle' | 'listening' | 'thinking' | 'speaking';

export const CORE_LABELS: Record<HudCoreState, Text> = {
  idle: { es: 'En reposo', en: 'Idle' },
  listening: { es: 'Escuchando', en: 'Listening' },
  thinking: { es: 'Pensando', en: 'Thinking' },
  speaking: { es: 'Hablando', en: 'Speaking' },
};

export type SystemId = 'personal' | 'code' | 'case';

export interface TarsSystem {
  id: SystemId;
  name: Text;
  agents: { id: string; label: Text }[];
}

/** Systems as the HUD rail lists them (systems/<id>/system.toml). */
export const TARS_SYSTEMS: TarsSystem[] = [
  {
    id: 'personal',
    name: { es: 'Asistente personal', en: 'Personal assistant' },
    agents: [
      { id: 'mail', label: { es: 'Correo', en: 'Mail' } },
      { id: 'calendar', label: { es: 'Calendario', en: 'Calendar' } },
      { id: 'meetings', label: { es: 'Reuniones', en: 'Meetings' } },
    ],
  },
  {
    id: 'code',
    name: { es: 'Agentes de código', en: 'Code agents' },
    agents: [
      { id: 'plan', label: { es: 'Planifica', en: 'Plan' } },
      { id: 'code', label: { es: 'Programa', en: 'Code' } },
      { id: 'tests', label: { es: 'Tests', en: 'Tests' } },
      { id: 'review', label: { es: 'Revisa', en: 'Review' } },
    ],
  },
  {
    id: 'case',
    name: { es: 'CASE', en: 'CASE' },
    agents: [
      { id: 'pm', label: { es: 'PM', en: 'PM' } },
      { id: 'developer', label: { es: 'Developer', en: 'Developer' } },
      { id: 'code-reviewer', label: { es: 'Code review', en: 'Code review' } },
      { id: 'git', label: { es: 'Git', en: 'Git' } },
      { id: 'researcher', label: { es: 'Research', en: 'Research' } },
      { id: 'refuter', label: { es: 'Refuter', en: 'Refuter' } },
      { id: 'red-team', label: { es: 'Red team', en: 'Red team' } },
      { id: 'optimizer', label: { es: 'Optimizer', en: 'Optimizer' } },
      { id: 'html', label: { es: 'HTML', en: 'HTML' } },
    ],
  },
];

/** Tones of server/orders.py: teal running, ok green, amber attention, red failure. */
export type Tone = 'teal' | 'ok' | 'amber' | 'red';

export const TONE_COLOR: Record<Tone, string> = {
  teal: 'var(--teal)',
  ok: 'var(--ok)',
  amber: 'var(--amber)',
  red: 'var(--danger)',
};

/** The path of an order through TARS, as the walkthrough highlights it. */
export type StageId = 'ws' | 'session' | 'delegate' | 'system' | 'state' | 'report';

export const STAGES: { id: StageId; name: Text; detail: Text }[] = [
  {
    id: 'ws',
    name: { es: 'Navegador', en: 'Browser' },
    detail: {
      es: 'El HUD envía tu frase por WebSocket al servidor local (FastAPI), que solo escucha en tu máquina.',
      en: 'The HUD sends your sentence over a WebSocket to the local server (FastAPI), which only listens on your machine.',
    },
  },
  {
    id: 'session',
    name: { es: 'TARS', en: 'TARS' },
    detail: {
      es: 'TARS es una sesión del Claude Agent SDK. Decide qué sistema debe hacer el trabajo; él nunca lo hace.',
      en: 'TARS is a Claude Agent SDK session. It decides which system should do the job; it never does the job itself.',
    },
  },
  {
    id: 'delegate',
    name: { es: 'Encargo', en: 'Hand-off' },
    detail: {
      es: 'Para encargar usa Bash con scripts/delegate.py. Antes de ejecutarse, un hook revisa el comando: por ejemplo, en CASE exige decir el proyecto.',
      en: 'To hand off it runs scripts/delegate.py through Bash. Before it runs, a hook checks the command: in CASE, for example, it requires naming the project.',
    },
  },
  {
    id: 'system',
    name: { es: 'Sistema', en: 'System' },
    detail: {
      es: 'delegate.py abre otra sesión de Claude en la carpeta del sistema, con sus agentes y sus reglas, y deja un registro de la orden.',
      en: 'delegate.py opens another Claude session in the system’s folder, with its agents and its rules, and records the order.',
    },
  },
  {
    id: 'state',
    name: { es: 'Estado', en: 'State' },
    detail: {
      es: 'El HUD sigue la orden leyendo procesos y ficheros, sin llamar al modelo: trabajando, esperando a una herramienta, verificando, verificada…',
      en: 'The HUD follows the order by reading processes and files, without calling the model: working, waiting on a tool, verifying, verified…',
    },
  },
  {
    id: 'report',
    name: { es: 'Aviso', en: 'Report' },
    detail: {
      es: 'Cuando una orden en segundo plano termina, el servidor le da a TARS un turno con el resultado y él te lo cuenta sin que se lo pidas.',
      en: 'When a background order finishes, the server gives TARS a turn with the result, and it tells you without being asked.',
    },
  },
];

export interface HudLine {
  who: 'user' | 'tars' | 'event';
  text: Text;
  /** Bulleted lines under the text, for TARS answers. */
  items?: Text[];
}

export interface HudStep {
  ms: number;
  core: HudCoreState;
  stage: StageId;
  /** A chat line appended at this step. */
  line?: HudLine;
  /** The order the rail shows, if any. */
  order?: { system: SystemId; agents: string[]; state: Text; tone: Tone };
}

export interface HudScenario {
  id: string;
  prompt: Text;
  steps: HudStep[];
}

export const HUD_SCENARIOS: HudScenario[] = [
  {
    id: 'agenda',
    prompt: { es: '¿Qué tengo hoy?', en: 'What do I have today?' },
    steps: [
      { ms: 1100, core: 'listening', stage: 'ws', line: { who: 'user', text: { es: '¿Qué tengo hoy?', en: 'What do I have today?' } } },
      { ms: 1500, core: 'thinking', stage: 'session' },
      {
        ms: 1700,
        core: 'thinking',
        stage: 'delegate',
        line: { who: 'event', text: { es: 'delegate.py personal "agenda y correo de hoy"', en: 'delegate.py personal "today’s agenda and mail"' } },
      },
      {
        ms: 1900,
        core: 'thinking',
        stage: 'system',
        order: { system: 'personal', agents: ['calendar', 'mail'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1500,
        core: 'thinking',
        stage: 'state',
        order: { system: 'personal', agents: [], state: { es: 'Terminada', en: 'Done' }, tone: 'ok' },
      },
      {
        ms: 3200,
        core: 'speaking',
        stage: 'session',
        line: {
          who: 'tars',
          text: { es: 'Buenos días. Esto es lo de hoy:', en: 'Good morning. Here is today:' },
          items: [
            { es: '10:00 · Revisión de producto (30 min)', en: '10:00 · Product review (30 min)' },
            { es: '13:30 · Comida con Laura', en: '13:30 · Lunch with Laura' },
            { es: '17:00 · Llamada con el equipo de diseño', en: '17:00 · Call with the design team' },
            {
              es: 'Tienes 3 correos por responder; ¿te preparo un borrador?',
              en: 'You have 3 emails to answer; shall I draft a reply?',
            },
          ],
        },
      },
      { ms: 600, core: 'idle', stage: 'session' },
    ],
  },
  {
    id: 'code',
    prompt: { es: 'Añade modo oscuro a la web', en: 'Add dark mode to the site' },
    steps: [
      { ms: 1100, core: 'listening', stage: 'ws', line: { who: 'user', text: { es: 'Añade modo oscuro a la web', en: 'Add dark mode to the site' } } },
      { ms: 1400, core: 'thinking', stage: 'session' },
      {
        ms: 1600,
        core: 'thinking',
        stage: 'delegate',
        line: { who: 'event', text: { es: 'delegate.py code "añadir modo oscuro"', en: 'delegate.py code "add dark mode"' } },
      },
      {
        ms: 1500,
        core: 'thinking',
        stage: 'system',
        order: { system: 'code', agents: ['plan'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1500,
        core: 'thinking',
        stage: 'state',
        order: { system: 'code', agents: ['code'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1900,
        core: 'thinking',
        stage: 'state',
        order: { system: 'code', agents: ['tests'], state: { es: 'Esperando a Bash · pytest · 1 min', en: 'Waiting on Bash · pytest · 1 min' }, tone: 'teal' },
      },
      {
        ms: 1500,
        core: 'thinking',
        stage: 'state',
        order: { system: 'code', agents: ['review'], state: { es: 'Verificando', en: 'Verifying' }, tone: 'teal' },
      },
      {
        ms: 1200,
        core: 'thinking',
        stage: 'state',
        order: { system: 'code', agents: [], state: { es: 'Verificada', en: 'Verified' }, tone: 'ok' },
      },
      {
        ms: 2800,
        core: 'speaking',
        stage: 'session',
        line: {
          who: 'tars',
          text: {
            es: 'Hecho. Planificado, programado, con los tests en verde y revisado. La verificación del sistema ha pasado.',
            en: 'Done. Planned, written, tests green and reviewed. The system’s verification passed.',
          },
        },
      },
      { ms: 600, core: 'idle', stage: 'session' },
    ],
  },
  {
    id: 'case',
    prompt: { es: 'En CASE, implementa Apple Pay en Nova Shop', en: 'In CASE, implement Apple Pay in Nova Shop' },
    steps: [
      {
        ms: 1100,
        core: 'listening',
        stage: 'ws',
        line: { who: 'user', text: { es: 'En CASE, implementa Apple Pay en Nova Shop', en: 'In CASE, implement Apple Pay in Nova Shop' } },
      },
      { ms: 1400, core: 'thinking', stage: 'session' },
      {
        ms: 1700,
        core: 'thinking',
        stage: 'delegate',
        line: {
          who: 'event',
          text: {
            es: 'delegate.py case "Apple Pay" --project nova-shop --background',
            en: 'delegate.py case "Apple Pay" --project nova-shop --background',
          },
        },
      },
      {
        ms: 2200,
        core: 'speaking',
        stage: 'system',
        line: {
          who: 'tars',
          text: {
            es: 'Encargado a CASE en Nova Shop. Va en segundo plano: te aviso cuando termine.',
            en: 'Handed to CASE in Nova Shop. It runs in the background: I will tell you when it is done.',
          },
        },
        order: { system: 'case', agents: ['pm'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1600,
        core: 'idle',
        stage: 'state',
        order: { system: 'case', agents: ['researcher', 'refuter'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1600,
        core: 'idle',
        stage: 'state',
        order: { system: 'case', agents: ['developer'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1600,
        core: 'idle',
        stage: 'state',
        order: { system: 'case', agents: ['code-reviewer', 'git'], state: { es: 'Trabajando', en: 'Working' }, tone: 'teal' },
      },
      {
        ms: 1300,
        core: 'idle',
        stage: 'report',
        order: { system: 'case', agents: [], state: { es: 'Terminada', en: 'Done' }, tone: 'ok' },
        line: { who: 'event', text: { es: 'Order 7f3a (case · nova-shop) ended: done', en: 'Order 7f3a (case · nova-shop) ended: done' } },
      },
      {
        ms: 3000,
        core: 'speaking',
        stage: 'report',
        line: {
          who: 'tars',
          text: {
            es: 'CASE ha terminado Apple Pay en Nova Shop: tarea en review y pull request abierta. Falta que la revises tú.',
            en: 'CASE has finished Apple Pay in Nova Shop: task in review and pull request open. It is waiting for your review.',
          },
        },
      },
      { ms: 600, core: 'idle', stage: 'report' },
    ],
  },
];
