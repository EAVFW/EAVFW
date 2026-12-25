import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { EAVClientProvider } from '@eavfw/manifest';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

import { EavPage } from './components/EavPage';
import type { EavPageProps } from './components/EavPage';
import { EavProvider } from './EavProvider';
import type { EavUser } from './EavProvider';
import type { Extensions } from './extensions';
import type { UiKit } from './kit';
import type { Navigation, NavigationAttempt } from './navigation';
import type { Preset } from './preset';

export interface SentRequest {
  method: string;
  url: URL;
  body: Record<string, unknown> | undefined;
}

export interface Answer {
  status?: number;
  /** An empty text for an answer without a body. */
  body?: unknown;
}

/** Stands in for the server. Remembers what it was asked, and knows no filters. */
export class TestServer {
  tables: Record<string, IRecord[]> = {};
  requests: SentRequest[] = [];
  /** Answers first. Return undefined to leave the request to the tables. */
  override: (request: SentRequest) => Answer | Promise<Answer> | undefined = () => undefined;

  reset(tables: Record<string, IRecord[]>): void {
    this.tables = tables;
    this.requests = [];
    this.override = () => undefined;
  }

  /** Requests for the rows of a list, latest last. */
  lists(collection: string): URLSearchParams[] {
    return this.requests
      .filter(({ url }) => url.pathname === `/api/entities/${collection}`)
      .map(({ url }) => url.searchParams)
      .filter((query) => query.get('$top') !== '0');
  }

  sent(method: string): SentRequest[] {
    return this.requests.filter((request) => request.method === method);
  }

  readonly fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request: SentRequest = {
      method: init?.method ?? 'GET',
      url: new URL(String(input), 'https://app.test'),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
    this.requests.push(request);
    const { status = 200, body } = (await this.override(request)) ?? this.answer(request);
    return new Response(body === '' ? '' : JSON.stringify(body ?? {}), { status });
  };

  answer({ method, url, body }: SentRequest): Answer {
    const [, , , collection, , id] = url.pathname.split('/');
    const table = (this.tables[collection] ??= []);
    const record = table.find((row) => row.id === id);
    if (method === 'POST') {
      const created = { ...body, id: `created-${table.length + 1}` } as IRecord;
      table.push(created);
      return { body: { id: created.id } };
    }
    if (method === 'DELETE') {
      this.tables[collection] = table.filter((row) => row !== record);
      return {};
    }
    if (id) {
      if (!record) return { status: 404 };
      if (method === 'PATCH') Object.assign(record, body);
      return { body: { value: { ...record } } };
    }
    const skip = Number(url.searchParams.get('$skip') ?? 0);
    const top = Number(url.searchParams.get('$top') ?? table.length);
    return { body: { items: table.slice(skip, skip + top), count: table.length } };
  }
}

/** A small router: addresses in memory, one guard, and a Back that asks it too. */
function useTestNavigation(start: string): { address: string; navigation: Navigation } {
  const [history, setHistory] = useState([start]);
  const current = useRef(history);
  const guard = useRef<(attempt: NavigationAttempt) => boolean>(() => false);
  const address = history[history.length - 1];

  const navigation = useMemo<Navigation>(() => {
    const show = (next: string[]) => {
      current.current = next;
      setHistory(next);
    };
    const attempt = (url: string, next: string[]) => {
      const proceed = () => show(next);
      if (!guard.current({ url, proceed })) proceed();
    };
    const now = () => current.current;
    const read = () => new URL(now()[now().length - 1], 'https://app.test');
    return {
      homeUrl: '/',
      areaUrl: (area) => `/?area=${area}`,
      listUrl: (entity, view) => `/${entity}${view ? `?view=${view}` : ''}`,
      dashboardUrl: (dashboard) => `/dashboards/${dashboard}`,
      appUrl: (app) => `/?app=${app}`,
      recordUrl: (entity, id) => `/${entity}/${id}`,
      createUrl: (entity, values = {}) => {
        const query = new URLSearchParams(values).toString();
        return `/${entity}/new${query && `?${query}`}`;
      },
      navigate: (url, { replace = false } = {}) =>
        attempt(url, [...(replace ? now().slice(0, -1) : now()), url]),
      back: () => {
        const next = now().slice(0, -1);
        if (next.length > 0) attempt(next[next.length - 1], next);
      },
      getParam: (name) => read().searchParams.get(name),
      setParam: (name, value) => {
        const url = read();
        url.searchParams.set(name, value);
        show([...now().slice(0, -1), url.pathname + url.search]);
      },
      withStartValues: (url, getValues) => {
        const { pathname, searchParams } = new URL(url, 'https://app.test');
        const added = Object.entries(getValues(pathname.split('/')[1]));
        added.forEach(([name, value]) => searchParams.set(name, value));
        return added.length > 0 ? `${pathname}?${searchParams}` : url;
      },
      guard: (handler) => {
        guard.current = handler;
        return () => {
          guard.current = () => false;
        };
      },
    };
  }, []);
  return { address, navigation };
}

export interface TestAppProps {
  start: string;
  kit: UiKit;
  preset: Preset;
  manifest: ManifestDefinition;
  /** Null for nobody. `isUserKnown` false while the app is finding out. */
  user?: EavUser | null;
  isUserKnown?: boolean;
  locale?: string;
  extensions?: Extensions;
  descriptionEntity?: string;
  logo?: { src: string; alt: string } | null;
  /** What the page shows besides what the address says. */
  page?: EavPageProps;
  /** Draws the address, so a test can see where it is. */
  renderAddress: (address: string) => ReactNode;
}

const TEST_USER: EavUser = { name: 'Test User', email: 'user@app.test', roles: ['Editor'] };

/** The frame with a page for each address, the way an app puts it together. */
export function TestApp({
  start,
  renderAddress,
  user = TEST_USER,
  isUserKnown = true,
  page,
  ...props
}: TestAppProps) {
  const { address, navigation } = useTestNavigation(start);
  const url = new URL(address, 'https://app.test');
  const [, place, name] = url.pathname.split('/');
  const isDashboard = place === 'dashboards';
  const viewName = url.searchParams.get('view') ?? undefined;
  const [cache] = useState(() => new Map());
  return (
    <SWRConfig value={{ provider: () => cache, dedupingInterval: 0, shouldRetryOnError: false }}>
      <EAVClientProvider baseUrl="/api">
        <EavProvider
          {...props}
          navigation={navigation}
          appName="DefaultApp"
          area={url.searchParams.get('area') ?? undefined}
          user={isUserKnown ? user : undefined}
        >
          {renderAddress(address)}
          <EavPage
            entityName={isDashboard ? undefined : place}
            recordId={isDashboard ? undefined : name}
            viewName={viewName}
            dashboardName={isDashboard ? name : undefined}
            {...page}
          />
        </EavProvider>
      </EAVClientProvider>
    </SWRConfig>
  );
}
