import type { APIRoute } from 'astro';

import { ABOUT, asText, BASE, readPages } from '../llms/readPages';

/** What there is to read, for a coding agent. */
export const GET: APIRoute = async ({ site }) => {
  const link = (path: string) => (site ? new URL(`${BASE}${path}`, site).href : `${BASE}${path}`);
  const groups = (await readPages()).map(({ label, pages }) => {
    const rows = pages.map(
      ({ id, title, description }) =>
        `- [${title}](${link(`/${id}.md`)})${description ? `: ${description}` : ''}`,
    );
    return `## ${label}\n\n${rows.join('\n')}`;
  });
  const all = `Everything in one file: [llms-full.txt](${link('/llms-full.txt')})`;
  return asText([ABOUT, all, ...groups].join('\n\n'));
};
