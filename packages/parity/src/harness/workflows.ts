import type { IRecord } from '@eavfw/manifest';

type Values = Record<string, unknown>;

export interface WorkflowAnswer {
  status: 'Succeded' | 'Failed';
  failedReason?: string;
  body?: Values;
  actions?: Record<string, { type: string; body?: unknown }>;
}

export interface Workflow {
  /** What it asks for before it starts. Without it the server gives an empty answer. */
  metadata?: { schema: object; uiSchema?: object };
  /** May change the tables. */
  run?: (input: Values, tables: Record<string, IRecord[]>) => WorkflowAnswer | void;
  /** The server never answers that it has started. */
  isEndless?: boolean;
  /** It is still running the first time somebody asks. */
  takesTime?: boolean;
}

export type Workflows = Record<string, Workflow>;

const ADDRESS = /\/workflows\/([^/]+)\/(metadata|runs)(?:\/([^/]+))?(\/status)?$/;

/** What a workflow gets as its payload: all that was sent, unless it is run for a record. */
export function getPayload(pathname: string, body: string): unknown {
  const sent = JSON.parse(body);
  return pathname.includes('/records/') ? (sent.payload ?? sent.values) : sent;
}

/** Runs the workflows of a scenario. Each is done at once unless it says otherwise. */
export class WorkflowServer {
  private readonly answers: WorkflowAnswer[] = [];
  private readonly askedFor = new Set<string>();
  /** Whether the page has fetched how the last one went. */
  hasToldResult = false;

  constructor(
    private readonly workflows: Workflows,
    private readonly tables: Record<string, IRecord[]>,
  ) {}

  isEndless(pathname: string, init?: RequestInit): boolean {
    const [, name = ''] = ADDRESS.exec(pathname) ?? [];
    return init?.method === 'POST' && this.workflows[name]?.isEndless === true;
  }

  readonly answer = async (pathname: string, init?: RequestInit): Promise<Response> => {
    const [, name = '', kind, run, status] = ADDRESS.exec(pathname) ?? [];
    const workflow = this.workflows[name];
    if (!workflow) return new Response('{}', { status: 404 });
    if (kind === 'metadata') {
      return workflow.metadata ? reply(workflow.metadata) : new Response();
    }
    if (init?.method === 'POST') return reply({ id: this.start(workflow, String(init.body)) });
    if (status) return reply({ completed: this.isDone(workflow, String(run)) });
    this.hasToldResult = true;
    return reply(this.answers[Number(run?.slice(1)) - 1]);
  };

  private isDone({ takesTime = false }: Workflow, run: string): boolean {
    const isFirstTime = !this.askedFor.has(run);
    this.askedFor.add(run);
    return !(takesTime && isFirstTime);
  }

  /** @returns The id of the run: `r1`, `r2` and so on. */
  private start({ run }: Workflow, input: string): string {
    this.hasToldResult = false;
    const done: WorkflowAnswer = { status: 'Succeded' };
    const answer = { body: {}, actions: {}, ...(run?.(JSON.parse(input), this.tables) ?? done) };
    return `r${this.answers.push(answer)}`;
  }
}

const reply = (body: unknown) => new Response(JSON.stringify(body));
