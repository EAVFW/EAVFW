'use strict';

const { existsSync, readdirSync, readFileSync, statSync } = require('node:fs');
const { dirname, isAbsolute, join, resolve } = require('node:path');

const { ManifestNames } = require('./ManifestNames.cjs');

const FILE = 'manifest.g.json';
/** By path, with the time the file was written, as an editor keeps the process for days. */
const read = new Map();

function readNames(path) {
  const { mtimeMs } = statSync(path);
  const known = read.get(path);
  if (known && known.mtimeMs === mtimeMs) return known.names;
  const json = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  const names = new ManifestNames(json);
  read.set(path, { mtimeMs, names });
  return names;
}

/** `src/{Namespace}.Models/obj/manifest.g.json`, seen from the folder that has `src`. */
function findInSolution(folder) {
  const src = join(folder, 'src');
  if (!existsSync(src)) return [];
  return readdirSync(src, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.endsWith('.Models'))
    .map((entry) => join(src, entry.name, 'obj', FILE))
    .filter((path) => existsSync(path));
}

function findAbove(start) {
  for (let folder = start; ; folder = dirname(folder)) {
    const found = findInSolution(folder);
    if (found.length > 0) return found;
    if (dirname(folder) === folder) return [];
  }
}

/**
 * The names in the manifest of the app a file belongs to, or why there are none.
 *
 * @param context - The one ESLint gives a rule.
 * @returns {{ names: ManifestNames } | { problem: string }}
 */
function getManifest(context) {
  const wanted = context.settings.eavfw?.manifest;
  const paths = wanted
    ? [isAbsolute(wanted) ? wanted : resolve(context.cwd, wanted)]
    : findAbove(dirname(resolve(context.cwd, context.filename)));
  if (paths.length > 1) return { problem: `there is more than one ${FILE}` };
  const [path] = paths;
  if (!path) return { problem: `there is no ${FILE}` };
  if (!existsSync(path)) return { problem: `there is no ${path}` };
  try {
    return { names: readNames(path) };
  } catch (error) {
    return { problem: `${path} cannot be read (${error.message})` };
  }
}

module.exports = { getManifest };
