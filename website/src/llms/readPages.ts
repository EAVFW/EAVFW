import { getCollection } from 'astro:content';

import { BANNER } from '../../banner.mjs';
import { sidebar } from '../../sidebar.mjs';
import { toPlainText } from './toPlainText';

export interface PlainPage {
  id: string;
  title: string;
  description?: string;
  text: string;
}

/** Every page in the order of the sidebar, in its groups. */
export async function readPages(): Promise<Array<{ label: string; pages: PlainPage[] }>> {
  const entries = new Map((await getCollection('docs')).map((entry) => [entry.id, entry]));
  return sidebar.map(({ label, items }) => ({
    label,
    pages: items.map((id) => {
      const entry = entries.get(id);
      if (!entry) throw new Error(`${id} is in the sidebar, but there is no such page`);
      return { id, ...entry.data, text: toPlainText(entry.body ?? '') };
    }),
  }));
}

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export const ABOUT =
  '# EAVFW\n\n> A framework for business apps. One JSON manifest gives the database, the API and the app. ' +
  'The logic of the UI is in the hooks of @eavfw/core, so the look can be your own.' +
  (BANNER && `\n\n${BANNER}`);

export const asText = (body: string): Response =>
  new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
