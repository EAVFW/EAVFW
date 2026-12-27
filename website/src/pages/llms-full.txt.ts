import type { APIRoute } from 'astro';

import { ABOUT, asText, readPages } from '../llms/readPages';

/** Every page as Markdown, one after the other. */
export const GET: APIRoute = async () => {
  const pages = (await readPages()).flatMap((group) => group.pages);
  return asText([ABOUT, ...pages.map(({ title, text }) => `# ${title}\n\n${text}`)].join('\n\n'));
};
