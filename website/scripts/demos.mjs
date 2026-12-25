import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (to) => fileURLToPath(new URL(to, import.meta.url));

/** Builds the apps the pages show in frames, and puts them where the site serves files from. */
for (const name of ['playground', 'showcase']) {
  execFileSync('npm', ['run', 'build', '--workspace', `packages/${name}`], {
    cwd: path('../..'),
    stdio: 'inherit',
  });
  const target = path(`../public/${name}`);
  if (existsSync(target)) rmSync(target, { recursive: true });
  cpSync(path(`../../packages/${name}/dist`), target, { recursive: true });
}
