import type { IRecord } from '@eavfw/manifest';

export type Row = IRecord & Record<string, unknown>;
type Predicate = (row: Row) => boolean;

const VALUE = String.raw`(?:'((?:[^']|'')*)'|([^\s()]+))`;
const CONTAINS = String.raw`contains\(([\w/]+), ?'((?:[^']|'')*)'\)`;
const COMPARISON = String.raw`([\w/]+) (eq|ne|ge|lt) ${VALUE}`;
const ANY = String.raw`(\w+)\/any\((\w+): ?\4\/([\w/]+) eq ${VALUE}\)`;
const TOKEN = String.raw`(\()|(\))|\b(and|or)\b`;

/** `author/name` reads the name of the expanded author. */
export const readValue = (row: Row, path: string): unknown =>
  path.split('/').reduce<unknown>((value, name) => (value as Row | null | undefined)?.[name], row);

/** Compares as OData does: dates as moments, the rest as text without regard to case. */
export function compareValues(value: unknown, wanted: string): number {
  if (typeof value === 'number') return value - Number(wanted);
  const text = String(value);
  if (/^\d{4}-\d\d-\d\d/.test(text)) return Date.parse(text) - Date.parse(wanted);
  return text.localeCompare(wanted, 'da', { sensitivity: 'accent' });
}

const unquote = (quoted: string): string => quoted.replace(/''/g, "'");

const toContains = (path: string, text: string): Predicate => {
  const wanted = unquote(text).toLowerCase();
  return (row) =>
    String(readValue(row, path) ?? '')
      .toLowerCase()
      .includes(wanted);
};

const toComparison =
  (path: string, operator: string, text: string | undefined, word: string): Predicate =>
  (row) => {
    const value = readValue(row, path) ?? null;
    if (word === 'null') return (value === null) === (operator === 'eq');
    if (value === null) return operator === 'ne';
    const order = compareValues(value, text === undefined ? word : unquote(text));
    if (operator === 'eq') return order === 0;
    if (operator === 'ne') return order !== 0;
    return operator === 'ge' ? order >= 0 : order < 0;
  };

/** The filters core writes: comparisons and `contains`, joined with `and`, `or` and brackets. */
export function toPredicate(filter: string): Predicate {
  const tokens = [...filter.matchAll(new RegExp(`${CONTAINS}|${ANY}|${COMPARISON}|${TOKEN}`, 'g'))];
  const next = () => tokens[0]?.at(-1);

  const readTerm = (): Predicate => {
    const token = tokens.shift();
    if (!token) return () => true;
    const [, inPath, inText, list, , member, anyText, anyWord, path, operator, text, word, opens] =
      token;
    if (opens) {
      const inside = readOr();
      tokens.shift();
      return inside;
    }
    if (inPath) return toContains(inPath, inText);
    if (path) return toComparison(path, operator, text, word);
    const isMember = toComparison(member, 'eq', anyText, anyWord);
    return (row) => ((readValue(row, list) ?? []) as Row[]).some(isMember);
  };
  const readAnd = (): Predicate => {
    const terms = [readTerm()];
    while (next() === 'and') {
      tokens.shift();
      terms.push(readTerm());
    }
    return (row) => terms.every((isMatch) => isMatch(row));
  };
  const readOr = (): Predicate => {
    const terms = [readAnd()];
    while (next() === 'or') {
      tokens.shift();
      terms.push(readAnd());
    }
    return (row) => terms.some((isMatch) => isMatch(row));
  };
  return readOr();
}

/** What `$expand` names, without what is wanted inside each: `customer($select=name),owner`. */
export function readExpandedNames(expand: string): string[] {
  const outermost = expand.toLowerCase().replace(/\s/g, '');
  const withoutInner = (text: string): string => {
    const shorter = text.replace(/\([^()]*\)/g, '');
    return shorter === text ? text : withoutInner(shorter);
  };
  return withoutInner(outermost).split(',');
}
