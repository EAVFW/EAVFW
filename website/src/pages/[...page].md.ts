import type { APIRoute, GetStaticPaths } from 'astro';

import { asText, readPages } from '../llms/readPages';

/** Every page also as Markdown, at its address with `.md` at the end. */
export const getStaticPaths = (async () => {
  const pages = (await readPages()).flatMap((group) => group.pages);
  return pages.map(({ id, title, text }) => ({ params: { page: id }, props: { title, text } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => asText(`# ${props.title}\n\n${props.text}`);
