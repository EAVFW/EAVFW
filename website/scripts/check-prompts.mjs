import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Every prompt of the skill must be on one page: the one it names itself. After a build, the text must also be in the
 * page as Markdown, which is what an agent reads.
 */
const path = (to) => fileURLToPath(new URL(to, import.meta.url));
const PROMPTS = path('../../.claude/skills/eavfw/prompts');
const PAGES = path('../src/content/docs');
const DIST = path('../dist');

const list = (folder, type) =>
  readdirSync(folder, { recursive: true })
    .map((file) => String(file).replaceAll('\\', '/'))
    .filter((file) => file.endsWith(type));

const pagesOf = new Map();
for (const file of list(PAGES, '.mdx')) {
  const page = file.slice(0, -'.mdx'.length);
  for (const [, id] of readFileSync(join(PAGES, file), 'utf8').matchAll(/<Prompt\s[^>]*?\bid="([^"]+)"/g)) {
    pagesOf.set(id, [...(pagesOf.get(id) ?? []), page]);
  }
}

const problems = [];
const prompts = list(PROMPTS, '.md');
if (prompts.length === 0) problems.push('There are no prompts');
for (const file of prompts) {
  const id = file.slice(0, -'.md'.length);
  const [, head, text] = readFileSync(join(PROMPTS, file), 'utf8').split(/^---\r?$/m);
  const page = /^page:\s*(\S+)/m.exec(head)?.[1];
  const found = pagesOf.get(id) ?? [];
  pagesOf.delete(id);
  if (found.length !== 1 || found[0] !== page) {
    problems.push(`${id}: must be once on ${page}, and is on ${found.join(' and ') || 'no page'}`);
  } else if (existsSync(DIST) && !readFileSync(join(DIST, `${page}.md`), 'utf8').includes(text.trim())) {
    problems.push(`${id}: the text is not in ${page}.md`);
  }
}
for (const [id, pages] of pagesOf) problems.push(`${id}: is on ${pages.join(' and ')}, but there is no such prompt`);

for (const problem of problems) console.error(problem);
console.log(`${prompts.length} prompts, ${problems.length} problems`);
if (problems.length > 0) process.exitCode = 1;
