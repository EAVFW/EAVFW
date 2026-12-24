import { MemoryServer } from '@eavfw/showcase/app';

import type { AppSetup } from './Ui';

const API = '/api/entities/';
const UNCHANGED = ['GET', undefined];

export interface SentRequest {
  /** `PATCH Orders/o1`. */
  to: string;
  body?: unknown;
}

/** The in-memory server, with a list of what was asked of it. */
export class RecordingServer {
  private readonly server: MemoryServer;
  private readonly createdIds: string[] = [];
  /** Whether the last save sent values along that were on the server already. */
  sentUnchanged = false;
  private pending = 0;
  private changes: SentRequest[] = [];
  private reads: URL[] = [];

  constructor(private readonly setup: AppSetup) {
    this.server = new MemoryServer(setup.manifest, setup.tables);
  }

  get isBusy(): boolean {
    return this.pending > 0;
  }

  readonly fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input), window.location.origin);
    if (url.pathname.endsWith('/.auth/me')) return this.describeUser();
    this.pending += 1;
    try {
      const address = url.pathname.slice(API.length).replace('/records', '').replace(/\/$/, '');
      if (UNCHANGED.includes(init?.method)) this.reads.push(url);
      else await this.note(init?.method ?? '', url.pathname, address, init?.body);
      const response = await this.server.fetch(input, init);
      if (init?.method === 'POST' && response.ok) {
        this.createdIds.push((await response.clone().json()).id);
      }
      return response;
    } finally {
      this.pending -= 1;
    }
  };

  /** What was sent since the last time this was asked. */
  takeChanges(): SentRequest[] {
    const taken = this.changes;
    this.changes = [];
    return taken;
  }

  get changesSoFar(): SentRequest[] {
    return this.changes.map(({ to, body }) => ({
      to: this.withKnownIds(to),
      ...(body === undefined ? {} : { body: JSON.parse(this.withKnownIds(JSON.stringify(body))) }),
    }));
  }

  /** Filter, order and page of the last rows read from a table. */
  getLastRead(collection: string): string {
    const isRows = ({ pathname, searchParams }: URL) =>
      pathname === `${API}${collection}` && searchParams.get('$top') !== '0';
    const query = this.reads.filter(isRows).pop()?.searchParams;
    return ['$filter', '$orderby', '$top', '$skip']
      .filter((name) => query?.get(name))
      .map((name) => `${name}=${query?.get(name)}`)
      .join('&')
      .replaceAll(', ', ',');
  }

  /** Ids of new records differ from run to run. Here they are `created1` and so on. */
  withKnownIds(text: string): string {
    return this.createdIds.reduce(
      (known, id, index) => known.replaceAll(id, `created${index + 1}`),
      text,
    );
  }

  /** Of a changed record, only what differs from the one on the server. */
  private async note(method: string, path: string, address: string, body?: BodyInit | null) {
    const to = `${method} ${address}`;
    if (!body) {
      this.changes.push({ to });
      return;
    }
    const values: object = JSON.parse(String(body));
    const { value: stored = {} } =
      method === 'PATCH' ? await (await this.server.fetch(path)).json() : {};
    const isNew = ([name, value]: [string, unknown]) =>
      JSON.stringify(value) !== JSON.stringify(stored[name]);
    const changed = Object.entries(values).filter(isNew);
    this.sentUnchanged = changed.length < Object.keys(values).length;
    this.changes.push({ to, body: Object.fromEntries(changed) });
  }

  private describeUser(): Response {
    const user = { sub: 'e1', name: 'Demo Admin', email: 'admin@demo.test' };
    return new Response(JSON.stringify({ ...user, role: this.setup.roles }));
  }
}
