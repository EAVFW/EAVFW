'use strict';

/** The letters and digits of a name, so that `Close Date` and `closeDate` are the same. */
const simplify = (name) =>
  String(name)
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();

/** How many letters must be changed, added or taken away. */
function countChanges(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(swap, row[j] + 1, next[j - 1] + 1));
    }
    row = next;
  }
  return row[b.length];
}

/** The name that was probably meant, or undefined when none is near. */
function findClosest(name, candidates) {
  const wanted = simplify(name);
  const allowed = Math.floor(wanted.length / 3);
  const [best] = candidates
    .map((candidate) => ({ candidate, changes: countChanges(wanted, simplify(candidate)) }))
    .filter(({ changes }) => changes <= allowed)
    .sort((a, b) => a.changes - b.changes);
  return best?.candidate;
}

const MOST = 12;

/** `Write 'stage'.`, or all there is to choose from when nothing is near. */
function sayWhatToWrite(suggestion, all) {
  if (suggestion !== undefined) return `Write '${suggestion}'.`;
  if (all.length === 0) return 'There is none.';
  const shown = all.slice(0, MOST).map((name) => `'${name}'`);
  return `There is ${shown.join(', ')}${all.length > MOST ? ' and more' : ''}.`;
}

module.exports = { findClosest, sayWhatToWrite, simplify };
