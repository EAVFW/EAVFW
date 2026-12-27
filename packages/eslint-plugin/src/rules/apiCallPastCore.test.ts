import { expect, it } from 'vitest';

import { runRule } from '../testRule';

const run = (code: string, options: unknown[] = []) =>
  runRule('api-call-past-core', code, { options });
const MESSAGE = expect.stringMatching(/^Do not call the API yourself\. Use useRecordList/);

it.each([
  "fetch('/api/entities/deals');",
  'fetch(`/api/entities/deals/${id}`, { method: "PATCH" });',
  "window.fetch('/api/entities/deals');",
  "globalThis['fetch']('/api/entities/deals');",
  "const url = '/api/entities/' + name; fetch(url);",
  "const API = '/api'; fetch(`${API}/entities/deals`);",
  'fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/entities/deals`);',
  "fetch('https://localhost:5001/api/entities/deals');",
  "fetch(new URL('/api/entities/deals', location.href));",
  "fetch(ready ? '/api/entities/deals' : '/.auth/me');",
  "axios.get('/api/entities/deals');",
  "const client = axios.create(); client.post('/api/entities/deals', deal);",
  "axios({ url: '/api/entities/deals' });",
  "useSWR(['/api/entities/deals', user], load);",
  'useSWR(() => id && `/api/entities/deals/${id}`, load);',
])('reports %s', (code) => {
  expect(run(code)).toEqual([MESSAGE]);
});

it.each([
  "fetch('/.auth/me');",
  "fetch('https://api.example.com/api/rates');",
  'fetch(`${WEATHER}/forecast`);',
  'fetch(url);',
  "fetch('/apiary');",
  "const fetch = makeFake(); fetch('/api/entities/deals');",
  "load('/api/entities/deals');",
  "useRecordList({ entityName: 'deal' });",
  'var a = a || {}; fetch(a);',
])('leaves %s', (code) => {
  expect(run(code)).toEqual([]);
});

it('lets the app name endpoints of its own', () => {
  const options = [{ allow: ['/api/reports/'] }];
  expect(run("fetch('/api/reports/today');", options)).toEqual([]);
  expect(run("fetch('/api/entities/deals');", options)).toEqual([MESSAGE]);
});
