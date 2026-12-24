import type { IRecord } from '@eavfw/manifest';

type Values = Record<string, unknown>;

export interface WorkflowAnswer {
  status: 'Succeded' | 'Failed';
  failedReason?: string;
  body?: Values;
  actions?: Record<string, { type: string; body?: unknown }>;
}

export interface Workflow {
  /** What it asks for before it starts. */
  metadata?: { schema: object; uiSchema?: object };
  /** May change the tables. */
  run?: (input: Values, tables: Record<string, IRecord[]>) => WorkflowAnswer | void;
  /** The server never answers that it has started. */
  isEndless?: boolean;
}

export type Workflows = Record<string, Workflow>;

const ADDRESS = /\/workflows\/([^/]+)\/(metadata|runs)(?:\/([^/]+))?(\/status)?$/;

/** Runs the workflows of a scenario. Each is done at once, or never. */
export class WorkflowServer {
  private readonly answers: WorkflowAnswer[] = [];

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
    if (kind === 'metadata') return reply(workflow.metadata ?? { schema: {}, uiSchema: {} });
    if (init?.method === 'POST') return reply({ id: this.start(workflow, String(init.body)) });
    return reply(status ? { completed: true } : this.answers[Number(run?.slice(1)) - 1]);
  };

  /** @returns The id of the run: `r1`, `r2` and so on. */
  private start({ run }: Workflow, input: string): string {
    const done: WorkflowAnswer = { status: 'Succeded' };
    const answer = { body: {}, actions: {}, ...(run?.(JSON.parse(input), this.tables) ?? done) };
    return `r${this.answers.push(answer)}`;
  }
}

const reply = (body: unknown) => new Response(JSON.stringify(body));
