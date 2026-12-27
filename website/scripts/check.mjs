import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Run after a build: every link inside the site must lead to a page and a place on it. */
const dist = join(dirname(fileURLToPath(import.meta.url)), '../dist');
const base = (process.env.SITE_BASE ?? '').replace(/\/$/, '');
const APPS = /^(playground|showcase|pagefind|_astro)\//;

const pages = new Map(
  readdirSync(dist, { recursive: true })
    .map((file) => String(file).replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.html') && !APPS.test(file))
    .map((file) => [file, readFileSync(join(dist, file), 'utf8')]),
);

const problems = [];
for (const [file, html] of pages) {
  for (const [, address] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    if (/^[a-z]+:/i.test(address)) continue;
    const { pathname, hash } = new URL(address, `http://x/${posix.join(base, file)}`);
    const path = decodeURIComponent(pathname).slice(base.length + 1);
    const target = path === '' || path.endsWith('/') ? `${path}index.html` : path;
    if (!pages.has(target)) {
      if (!existsSync(join(dist, target))) problems.push(`${file}: ${address} leads nowhere`);
    } else if (hash && !pages.get(target).includes(`id="${decodeURIComponent(hash.slice(1))}"`)) {
      problems.push(`${file}: ${address} is a place that is not on the page`);
    }
  }
}

for (const problem of problems) console.error(problem);
console.log(`${pages.size} pages, ${problems.length} links that are wrong`);
if (problems.length > 0) process.exitCode = 1;
