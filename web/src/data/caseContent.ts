export type Lang = 'es' | 'en';

type Text = { es: string; en: string };

export type AgentCategory = 'coord' | 'code' | 'rigor' | 'deliver';

/** The public CASE repository (MIT). */
export const REPO_URL = 'https://github.com/PhantomK02/case';

/** Category colours. Rigor splits in two: amber for the attackers, green for the investigators. */
export const PALETTE = {
  coord: '#48e5d4',
  code: '#6aa8ff',
  rigorAmber: '#f5b14c',
  rigorGreen: '#5ee3a1',
  deliver: '#b7a6f2',
  tars: '#b4f5ee',
  user: '#eaf4f5',
} as const;

export const CATEGORY_LABELS: { id: AgentCategory; color: string; es: string; en: string }[] = [
  { id: 'coord', color: PALETTE.coord, es: 'Coordinación', en: 'Coordination' },
  { id: 'code', color: PALETTE.code, es: 'Código y git', en: 'Code and git' },
  { id: 'rigor', color: PALETTE.rigorAmber, es: 'Rigor', en: 'Rigor' },
  { id: 'deliver', color: PALETTE.deliver, es: 'Entregables', en: 'Deliverables' },
];

export interface AgentSchema {
  /** What the agent is handed. */
  receives: Text;
  /** What it leaves behind, and where. */
  produces: Text;
  /** Who takes the work next. */
  handsTo: Text;
  /** The line it never crosses. */
  limit: Text;
}

export interface CaseAgentInfo {
  id: string;
  label: string;
  category: AgentCategory;
  color: string;
  /** Seed for the shape of its mini-core (rings, ticks, arcs). */
  seed: number;
  modelFamily: string;
  name: Text;
  tagline: Text;
  does: { es: string[]; en: string[] };
  neverDoes: Text;
  schema: AgentSchema;
}

export const CASE_AGENTS: CaseAgentInfo[] = [
  {
    id: 'pm',
    label: '[PM]',
    category: 'coord',
    color: PALETTE.coord,
    seed: 11,
    modelFamily: 'Claude',
    name: { es: 'Project Manager', en: 'Project Manager' },
    tagline: {
      es: 'Coordina la sesión, carga solo el contexto necesario y lleva tareas, proyecto y diario.',
      en: 'Runs the session, loads only the context it needs and keeps tasks, project and journal.',
    },
    does: {
      es: ['Crea y actualiza tareas en tasks/', 'Mantiene project.md y el diario', 'Delega con un brief de una línea y un destino concreto'],
      en: ['Creates and updates tasks in tasks/', 'Keeps project.md and the journal', 'Delegates with a one-line brief and a concrete destination'],
    },
    neverDoes: {
      es: 'Nunca escribe código ni ejecuta git que cambie nada.',
      en: 'Never writes code or runs git commands that change anything.',
    },
    schema: {
      receives: { es: 'Tu petición, project.md y la tarea abierta', en: 'Your request, project.md and the open task' },
      produces: { es: 'Tareas en tasks/, project.md y el diario al día', en: 'Tasks in tasks/, an up-to-date project.md and journal' },
      handsTo: { es: 'El agente que toca en cada paso, de researcher a optimizer', en: 'Whichever agent the step needs, from researcher to optimizer' },
      limit: { es: 'Ni código ni git', en: 'No code, no git' },
    },
  },
  {
    id: 'developer',
    label: '[DEV]',
    category: 'code',
    color: PALETTE.code,
    seed: 23,
    modelFamily: 'Claude',
    name: { es: 'Developer', en: 'Developer' },
    tagline: {
      es: 'Implementa una tarea en su repositorio y ejecuta su verificación.',
      en: 'Implements a task in its repository and runs its verification.',
    },
    does: {
      es: ['Escribe código ceñido al alcance de la tarea', 'Ejecuta los tests que pide la spec', 'Diseña pruebas contra LLM con el menor coste posible'],
      en: ['Writes code within the task’s scope', 'Runs the tests the spec asks for', 'Designs LLM tests at the lowest possible cost'],
    },
    neverDoes: {
      es: 'Nunca toca git: ni ramas, ni commits, ni push.',
      en: 'Never touches git: no branches, commits or pushes.',
    },
    schema: {
      receives: { es: 'Una tarea Ready con spec y criterios', en: 'A Ready task with spec and criteria' },
      produces: { es: 'Código y tests en el repo, con la verificación ejecutada', en: 'Code and tests in the repo, verification run' },
      handsTo: { es: 'code-reviewer, con un contexto limpio', en: 'code-reviewer, with a clean context' },
      limit: { es: 'Git es de git-manager', en: 'Git belongs to git-manager' },
    },
  },
  {
    id: 'git-manager',
    label: '[GIT]',
    category: 'code',
    color: PALETTE.code,
    seed: 37,
    modelFamily: 'Claude',
    name: { es: 'Git Manager', en: 'Git Manager' },
    tagline: {
      es: 'Estado, diffs, ramas, commits, push y pull requests de los cambios de una tarea.',
      en: 'Status, diffs, branches, commits, pushes and pull requests for a task’s changes.',
    },
    does: {
      es: ['Comprueba el git status completo y el email del proyecto', 'Añade al commit rutas concretas, nunca la carpeta entera', 'Abre la PR sin IDs de tarea ni firmas de IA'],
      en: ['Checks the full git status and the project email', 'Stages concrete paths, never the whole folder', 'Opens the PR with no task IDs or AI signatures'],
    },
    neverDoes: {
      es: 'Nunca escribe código ni hace nada destructivo sin que se lo pidas.',
      en: 'Never writes code or does anything destructive unless you ask.',
    },
    schema: {
      receives: { es: 'El diff revisado de una tarea', en: 'A task’s reviewed diff' },
      produces: { es: 'Rama, commit, push y pull request', en: 'Branch, commit, push and pull request' },
      handsTo: { es: 'Tú, que revisas la PR', en: 'You, to review the PR' },
      limit: { es: 'Sin reset --hard ni push --force si no lo pides', en: 'No reset --hard or push --force unless asked' },
    },
  },
  {
    id: 'code-reviewer',
    label: '[CODE-REVIEW]',
    category: 'rigor',
    color: PALETTE.rigorAmber,
    seed: 41,
    modelFamily: 'Gemini / Claude',
    name: { es: 'Code Reviewer', en: 'Code Reviewer' },
    tagline: {
      es: 'Revisa el diff con un contexto limpio, y con otra familia de modelo si está Gemini.',
      en: 'Reviews the diff with a clean context, and with another model family when Gemini is there.',
    },
    does: {
      es: ['Contrasta el diff con la spec y sus criterios', 'Busca bugs, tests que faltan, secretos y cambios fuera de alcance', 'Si el diff toca auth, IAM, prompts, tools o secretos, avisa: needs red-team'],
      en: ['Checks the diff against the spec and its criteria', 'Looks for bugs, missing tests, secrets and scope creep', 'If the diff touches auth, IAM, prompts, tools or secrets, flags: needs red-team'],
    },
    neverDoes: {
      es: 'Solo informa: nunca edita ficheros.',
      en: 'Only reports: never edits files.',
    },
    schema: {
      receives: { es: 'Spec, diff y salida de los tests', en: 'Spec, diff and test output' },
      produces: { es: 'Veredicto y hallazgos con evidencia', en: 'A verdict and findings with evidence' },
      handsTo: { es: 'developer si hay bloqueos, red-team si da la señal; si no, git-manager', en: 'developer on blockers, red-team on the signal; otherwise git-manager' },
      limit: { es: 'No toca el código que juzga', en: 'Never touches the code it judges' },
    },
  },
  {
    id: 'researcher',
    label: '[RESEARCH]',
    category: 'rigor',
    color: PALETTE.rigorGreen,
    seed: 53,
    modelFamily: 'Claude + Google',
    name: { es: 'Researcher', en: 'Researcher' },
    tagline: {
      es: 'Informes con fuentes: investigación en la web o análisis de un repositorio.',
      en: 'Sourced reports: web research or the analysis of a repository.',
    },
    does: {
      es: ['Analiza la arquitectura de un repo sin modificarlo', 'Añade una segunda búsqueda con Google vía Gemini', 'Pasa sus conclusiones por refuter'],
      en: ['Analyses a repo’s architecture without changing it', 'Adds a second search with Google through Gemini', 'Puts its conclusions through refuter'],
    },
    neverDoes: {
      es: 'Solo lectura: nunca cambia código ni afirma algo sin fuente.',
      en: 'Read-only: never changes code or claims anything without a source.',
    },
    schema: {
      receives: { es: 'Una pregunta o un repo que analizar', en: 'A question, or a repo to analyse' },
      produces: { es: 'Un informe con fuentes en research/', en: 'A sourced report in research/' },
      handsTo: { es: 'refuter, antes de que nadie lo use', en: 'refuter, before anyone relies on it' },
      limit: { es: 'Solo lectura', en: 'Read-only' },
    },
  },
  {
    id: 'refuter',
    label: '[REFUTE]',
    category: 'rigor',
    color: PALETTE.rigorAmber,
    seed: 67,
    modelFamily: 'Gemini / Claude',
    name: { es: 'Refuter', en: 'Refuter' },
    tagline: {
      es: 'Intenta romper hipótesis y propuestas con evidencia antes de que alguien se apoye en ellas.',
      en: 'Tries to break hypotheses and proposals with evidence before anyone relies on them.',
    },
    does: {
      es: ['Comprueba por su cuenta las fuentes del autor', 'Dice dónde falla cada afirmación y por qué', 'Corre en la familia contraria al autor: Gemini o Claude'],
      en: ['Checks the author’s sources on its own', 'Says where each claim fails and why', 'Runs on the author’s opposite family: Gemini or Claude'],
    },
    neverDoes: {
      es: 'Nunca propone alternativas: adaptar la propuesta es trabajo del autor.',
      en: 'Never proposes alternatives: adapting the proposal is the author’s job.',
    },
    schema: {
      receives: { es: 'El caso del autor en research/…-refutation.md', en: 'The author’s case in research/…-refutation.md' },
      produces: { es: 'Objeciones con evidencia, afirmación por afirmación', en: 'Objections with evidence, claim by claim' },
      handsTo: { es: 'El autor, que decide tras comprobarlas', en: 'The author, who decides after checking them' },
      limit: { es: 'Dos rondas como mucho', en: 'Two rounds at most' },
    },
  },
  {
    id: 'red-team',
    label: '[RED-TEAM]',
    category: 'rigor',
    color: PALETTE.rigorAmber,
    seed: 79,
    modelFamily: 'Gemini / Claude',
    name: { es: 'Red Team', en: 'Red Team' },
    tagline: {
      es: 'Auditoría de seguridad ofensiva en solo lectura: código, IaC, IAM, prompts, RAG y herramientas del agente.',
      en: 'Read-only offensive security audit: code, IaC, IAM, prompts, RAG and the agent’s tools.',
    },
    does: {
      es: ['Busca caminos de ataque concretos, no listas genéricas', 'Escribe cada PoC como un test con mocks, sin red', 'Corre en Gemini, sin terminal; Claude refuta lo que no tiene PoC'],
      en: ['Hunts for concrete attack paths, not generic checklists', 'Writes each PoC as a test spec with mocks and no network', 'Runs on Gemini, with no shell; Claude refutes whatever has no PoC'],
    },
    neverDoes: {
      es: 'Nunca escribe código, ni ejecuta exploits, ni toca entornos en vivo.',
      en: 'Never writes code, runs exploits or touches live environments.',
    },
    schema: {
      receives: { es: 'Un alcance, o la señal «needs red-team» de code-reviewer', en: 'A scope, or code-reviewer’s “needs red-team” signal' },
      produces: { es: 'Un informe de auditoría en research/ con sus PoC', en: 'An audit report in research/ with its PoCs' },
      handsTo: { es: 'refuter en Claude; los críticos, a ti al momento', en: 'refuter on Claude; criticals, to you straight away' },
      limit: { es: 'Solo lectura', en: 'Read-only' },
    },
  },
  {
    id: 'optimizer',
    label: '[OPT]',
    category: 'rigor',
    color: PALETTE.rigorGreen,
    seed: 89,
    modelFamily: 'Claude',
    name: { es: 'Optimizer', en: 'Optimizer' },
    tagline: {
      es: 'Auditoría de latencia y coste, en la nube y en llamadas a LLM, con medidas y cuentas.',
      en: 'Latency and cost audit, in the cloud and in LLM calls, with measurements and the maths.',
    },
    does: {
      es: ['Mide una línea base antes de proponer nada', 'Escribe el ROI: ms o €/mes ahorrados frente al coste de hacerlo', 'Fija cómo medir el antes y el después'],
      en: ['Measures a baseline before proposing anything', 'Writes the ROI: ms or €/month saved against the cost of doing it', 'Sets how to measure before and after'],
    },
    neverDoes: {
      es: 'Nunca propone sin medir, ni lanza pruebas de pago sin tu permiso.',
      en: 'Never proposes without measuring, or runs paid benchmarks without your consent.',
    },
    schema: {
      receives: { es: 'Un objetivo de latencia o coste y su repo', en: 'A latency or cost goal and its repo' },
      produces: { es: 'Un informe de auditoría en research/ con ROI', en: 'An audit report in research/ with ROI' },
      handsTo: { es: 'refuter en Gemini, siempre', en: 'refuter on Gemini, always' },
      limit: { es: 'Sin medida, solo «candidatos a medir»', en: 'No measurement, only “candidates to measure”' },
    },
  },
  {
    id: 'html-designer',
    label: '[HTML]',
    category: 'deliver',
    color: PALETTE.deliver,
    seed: 101,
    modelFamily: 'Claude + Gemini',
    name: { es: 'HTML Designer', en: 'HTML Designer' },
    tagline: {
      es: 'El agente de entregables: presentaciones e informes HTML, y también Word, PDF y diagramas Mermaid.',
      en: 'The deliverables agent: HTML presentations and reports, plus Word, PDF and Mermaid diagrams.',
    },
    does: {
      es: ['Aprende el lenguaje visual de tus HTML de ejemplo y propone direcciones', 'Pasa a Word o PDF contenido ya aprobado', 'Revisa su propio resultado: audiencia y señales de texto hecho por IA'],
      en: ['Learns the visual language of your example HTMLs and proposes directions', 'Turns approved content into Word or PDF', 'Checks its own output: audience and signs of AI-made text'],
    },
    neverDoes: {
      es: 'Nunca decide el contenido.',
      en: 'Never decides the content.',
    },
    schema: {
      receives: { es: 'Un guion revisado y la marca configurada', en: 'A reviewed script and the configured brand' },
      produces: { es: 'Un HTML autocontenido en artifacts/, o un Word o PDF', en: 'A self-contained HTML in artifacts/, or a Word or PDF' },
      handsTo: { es: 'Tú, tras su propia revisión', en: 'You, after its own review' },
      limit: { es: 'Maqueta lo decidido', en: 'Lays out what was decided' },
    },
  },
];

/* ---------------------------------------------------------------------------
 * Worked example: one request, from the chat with TARS to a pull request.
 * ------------------------------------------------------------------------- */

export interface ChatMessage {
  speaker: Text;
  color: string;
  /** Right-aligned bubble: the person, not an agent. */
  fromUser?: boolean;
  text: Text;
}

export interface FileChange {
  path: string;
  change: 'new' | 'edit';
}

export interface ScrollyStep {
  id: string;
  navLabel: string;
  color: string;
  model: string;
  messages: ChatMessage[];
  title: Text;
  summary: Text;
  artifactTitle: string;
  artifactLines: { es: string[]; en: string[] };
  kanbanColumn: 'none' | 'in_progress' | 'review';
  kanbanNote: Text;
  branch?: string;
  pr?: string;
  files: FileChange[];
}

/** Every file of the example project, in the order the explorer lists them. */
export const SCROLLY_FILES = [
  'project.md',
  'tasks/SHOP-014-apple-pay.md',
  'research/2026-12-14-apple-pay-options.md',
  'research/2026-12-14-apple-pay-refutation.md',
  'journal/2026-12-14.md',
];

export const SCROLLY_STEPS: ScrollyStep[] = [
  {
    id: 'request',
    navLabel: 'TARS',
    color: PALETTE.tars,
    model: 'TARS',
    messages: [
      {
        speaker: { es: 'Tú', en: 'You' },
        color: PALETTE.user,
        fromUser: true,
        text: {
          es: 'TARS, añade Apple Pay al checkout de Nova Shop y déjame la PR lista para revisar.',
          en: 'TARS, add Apple Pay to the Nova Shop checkout and leave me a PR ready to review.',
        },
      },
      {
        speaker: { es: 'TARS', en: 'TARS' },
        color: PALETTE.tars,
        text: {
          es: 'Abro una sesión de CASE en nova-shop y se lo paso a PM.',
          en: 'Opening a CASE session on nova-shop and handing it to PM.',
        },
      },
    ],
    title: { es: 'Lo pides como se lo pedirías a una persona', en: 'You ask the way you would ask a person' },
    summary: {
      es: 'Sin tickets ni diez terminales abiertas. TARS reconoce el proyecto y abre la sesión allí: desde ese momento, ningún agente puede leer ni escribir en otro.',
      en: 'No tickets, no ten open terminals. TARS recognises the project and opens the session there: from then on, no agent can read or write anywhere else.',
    },
    artifactTitle: 'session',
    artifactLines: {
      es: ['proyecto: nova-shop', 'carpeta: case-vault-personal/projects/nova-shop', 'primer agente: pm'],
      en: ['project: nova-shop', 'folder: case-vault-personal/projects/nova-shop', 'first agent: pm'],
    },
    kanbanColumn: 'none',
    kanbanNote: { es: 'Aún no hay tarea', en: 'No task yet' },
    files: [],
  },
  {
    id: 'pm',
    navLabel: 'PM',
    color: PALETTE.coord,
    model: 'Claude',
    messages: [
      {
        speaker: { es: '[PM]', en: '[PM]' },
        color: PALETTE.coord,
        text: {
          es: 'Creada SHOP-014, Apple Pay en el checkout. Antes de programar, delego en researcher para ver cómo encaja con la pasarela actual.',
          en: 'Created SHOP-014, Apple Pay at checkout. Before any code, delegating to researcher to see how it fits the current gateway.',
        },
      },
    ],
    title: { es: 'PM convierte la petición en una tarea', en: 'PM turns the request into a task' },
    summary: {
      es: 'Lee solo project.md, crea SHOP-014 con criterios que se pueden comprobar y la pone en curso. No toca el repositorio.',
      en: 'It reads only project.md, creates SHOP-014 with checkable criteria and moves it to in progress. It never touches the repository.',
    },
    artifactTitle: 'tasks/SHOP-014-apple-pay.md',
    artifactLines: {
      es: ['status: in_progress   priority: high', 'Objetivo: Apple Pay en Safari sin recargar el checkout', '- [ ] Botón visible solo si el dispositivo lo admite'],
      en: ['status: in_progress   priority: high', 'Goal: Apple Pay in Safari without reloading checkout', '- [ ] Button shown only when the device supports it'],
    },
    kanbanColumn: 'in_progress',
    kanbanNote: { es: 'Creada por PM', en: 'Created by PM' },
    files: [
      { path: 'tasks/SHOP-014-apple-pay.md', change: 'new' },
      { path: 'project.md', change: 'edit' },
    ],
  },
  {
    id: 'research',
    navLabel: 'RESEARCH',
    color: PALETTE.rigorGreen,
    model: 'Claude + Google',
    messages: [
      {
        speaker: { es: '[RESEARCH]', en: '[RESEARCH]' },
        color: PALETTE.rigorGreen,
        text: {
          es: 'Nova Shop ya usa Stripe Elements. Recomiendo Express Checkout reutilizando el webhook actual. Paso el informe a refuter.',
          en: 'Nova Shop already uses Stripe Elements. I recommend Express Checkout, reusing the current webhook. Sending the report to refuter.',
        },
      },
    ],
    title: { es: 'Research estudia el código y las opciones', en: 'Research studies the code and the options' },
    summary: {
      es: 'En solo lectura, compara dos caminos sobre el código real de la tienda y deja un informe con fuentes fechadas.',
      en: 'Read-only, it compares two routes against the shop’s real code and leaves a report with dated sources.',
    },
    artifactTitle: 'research/2026-12-14-apple-pay-options.md',
    artifactLines: {
      es: ['A: Apple Pay JS directo (certificados a mano)', 'B: Stripe Express Checkout (recomendada)', 'Fuentes: docs de Stripe y de Apple'],
      en: ['A: raw Apple Pay JS (certificates by hand)', 'B: Stripe Express Checkout (recommended)', 'Sources: Stripe and Apple docs'],
    },
    kanbanColumn: 'in_progress',
    kanbanNote: { es: 'Informe de opciones', en: 'Options report' },
    files: [{ path: 'research/2026-12-14-apple-pay-options.md', change: 'new' }],
  },
  {
    id: 'refute',
    navLabel: 'REFUTE',
    color: PALETTE.rigorAmber,
    model: 'Gemini',
    messages: [
      {
        speaker: { es: '[REFUTE] Gemini', en: '[REFUTE] Gemini' },
        color: PALETTE.rigorAmber,
        text: {
          es: 'La afirmación 1 no se sostiene: sin el fichero de asociación de dominio en /.well-known/, Safari no muestra el botón.',
          en: 'Claim 1 does not hold: without the domain association file under /.well-known/, Safari never shows the button.',
        },
      },
    ],
    title: { es: 'Otro modelo intenta romper el plan antes de programar', en: 'Another model tries to break the plan before any code' },
    summary: {
      es: 'Gemini no escribió la propuesta, así que no comparte sus puntos ciegos. Encuentra un fallo que solo aparecería en producción. El autor lo comprueba y lo acepta.',
      en: 'Gemini did not write the proposal, so it does not share its blind spots. It finds a failure that would only show up in production. The author checks it and accepts it.',
    },
    artifactTitle: 'research/2026-12-14-apple-pay-refutation.md',
    artifactLines: {
      es: ['Objeción: falta /.well-known/apple-developer-merchantid-…', 'Decisión: aceptada, se añade a la spec', 'Rondas: 1 de 2'],
      en: ['Objection: /.well-known/apple-developer-merchantid-… missing', 'Decision: accepted, added to the spec', 'Rounds: 1 of 2'],
    },
    kanbanColumn: 'in_progress',
    kanbanNote: { es: 'Spec corregida', en: 'Spec corrected' },
    files: [
      { path: 'research/2026-12-14-apple-pay-refutation.md', change: 'new' },
      { path: 'tasks/SHOP-014-apple-pay.md', change: 'edit' },
    ],
  },
  {
    id: 'dev',
    navLabel: 'DEV',
    color: PALETTE.code,
    model: 'Claude',
    messages: [
      {
        speaker: { es: '[DEV]', en: '[DEV]' },
        color: PALETTE.code,
        text: {
          es: 'ApplePayButton.tsx y la ruta /.well-known/ listos. 32 de 32 tests en verde. No he tocado git.',
          en: 'ApplePayButton.tsx and the /.well-known/ route are ready. 32 of 32 tests green. Git untouched.',
        },
      },
    ],
    title: { es: 'Developer programa sobre la spec ya corregida', en: 'Developer codes against the corrected spec' },
    summary: {
      es: 'Implementa el botón y el fichero que pidió Gemini, y ejecuta los tests. Tiene prohibido hacer commits: eso es de git-manager.',
      en: 'It builds the button and the file Gemini asked for, and runs the tests. It is not allowed to commit: that belongs to git-manager.',
    },
    artifactTitle: 'vitest run',
    artifactLines: {
      es: ['PASS  src/checkout/ApplePayButton.test.tsx', 'PASS  src/server/wellKnown.test.ts', 'Tests  32 passed (32)'],
      en: ['PASS  src/checkout/ApplePayButton.test.tsx', 'PASS  src/server/wellKnown.test.ts', 'Tests  32 passed (32)'],
    },
    kanbanColumn: 'in_progress',
    kanbanNote: { es: '32/32 tests', en: '32/32 tests' },
    files: [{ path: 'tasks/SHOP-014-apple-pay.md', change: 'edit' }],
  },
  {
    id: 'review-git',
    navLabel: 'CODE-REVIEW + GIT',
    color: PALETTE.rigorAmber,
    model: 'Gemini, Claude',
    messages: [
      {
        speaker: { es: '[CODE-REVIEW] Gemini', en: '[CODE-REVIEW] Gemini' },
        color: PALETTE.rigorAmber,
        text: {
          es: 'Diff contrastado con la spec: sin bloqueos. El fallback para Wallet vacío está cubierto. No toca auth ni secretos nuevos: sin señal para red-team.',
          en: 'Diff checked against the spec: no blockers. The empty Wallet fallback is covered. No auth or new secrets touched: no red-team signal.',
        },
      },
      {
        speaker: { es: '[GIT]', en: '[GIT]' },
        color: PALETTE.code,
        text: {
          es: 'Publicada feat/apple-pay y abierta la PR #52, con tu email y sin firmas de IA.',
          en: 'Pushed feat/apple-pay and opened PR #52, with your email and no AI signatures.',
        },
      },
    ],
    title: { es: 'Revisión con contexto limpio, y PR', en: 'Clean-context review, then the PR' },
    summary: {
      es: 'Gemini lee solo la spec, el diff y la salida de los tests, sin el historial de quien escribió. Después git-manager crea la rama y abre la pull request.',
      en: 'Gemini reads only the spec, the diff and the test output, with none of the author’s history. Then git-manager creates the branch and opens the pull request.',
    },
    artifactTitle: 'PR #52  feat/apple-pay',
    artifactLines: {
      es: ['feat(checkout): add Apple Pay via Express Checkout', 'code-review: 0 bloqueos', 'sin Co-Authored-By'],
      en: ['feat(checkout): add Apple Pay via Express Checkout', 'code-review: 0 blockers', 'no Co-Authored-By'],
    },
    kanbanColumn: 'review',
    kanbanNote: { es: 'PR #52 abierta', en: 'PR #52 open' },
    branch: 'feat/apple-pay',
    pr: 'PR #52',
    files: [
      { path: 'tasks/SHOP-014-apple-pay.md', change: 'edit' },
      { path: 'journal/2026-12-14.md', change: 'edit' },
    ],
  },
  {
    id: 'delivery',
    navLabel: 'TARS',
    color: PALETTE.tars,
    model: 'TARS',
    messages: [
      {
        speaker: { es: 'TARS', en: 'TARS' },
        color: PALETTE.tars,
        text: {
          es: 'Listo: Apple Pay está en la PR #52, con 32 tests en verde y el fichero de dominio que pidió Gemini. ¿La revisas?',
          en: 'Done: Apple Pay is in PR #52, with 32 green tests and the domain file Gemini asked for. Will you review it?',
        },
      },
    ],
    title: { es: 'TARS te lo resume y la última palabra es tuya', en: 'TARS sums it up and the last word is yours' },
    summary: {
      es: 'Ningún agente puede pasar una tarea a done. SHOP-014 se queda en review hasta que tú apruebes la PR.',
      en: 'No agent can move a task to done. SHOP-014 stays in review until you approve the PR.',
    },
    artifactTitle: 'journal/2026-12-14.md',
    artifactLines: {
      es: ['## Close', '- SHOP-014 en review, PR #52', '- Siguiente: probar en un iPhone y pasarla a done'],
      en: ['## Close', '- SHOP-014 in review, PR #52', '- Next: try it on an iPhone and move it to done'],
    },
    kanbanColumn: 'review',
    kanbanNote: { es: 'Esperando tu aprobación', en: 'Waiting for your approval' },
    branch: 'feat/apple-pay',
    pr: 'PR #52',
    files: [
      { path: 'journal/2026-12-14.md', change: 'edit' },
      { path: 'project.md', change: 'edit' },
    ],
  },
];
