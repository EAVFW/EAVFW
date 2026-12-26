import type { IRecord } from '@eavfw/manifest';

export type Row = IRecord & Record<string, unknown>;
type Predicate = (row: Row) => boolean;

/** What the server is strict about. An id is one of its own or that of a lookup. */
export type StrictKind = 'choice' | 'id';
/** By the path in a filter, `author/id`. Undefined for all else. */
export type FindKind = (path: string) => StrictKind | undefined;

/** The server does not answer a filter like this one. */
export class RefusedFilter extends Error {}

const VALUE = String.raw`(?:'((?:[^']|'')*)'|([^\s()]+))`;
/** One of the values between the brackets of `in`. */
const MEMBER = String.raw`(?:'((?:[^']|'')*)'|([^\s,]+))`;
const CONTAINS = String.raw`contains\(([\w/]+), ?'((?:[^']|'')*)'\)`;
const COMPARISON = String.raw`([\w/]+) (eq|ne|gt|ge|lt|le) ${VALUE}`;
const IN = String.raw`([\w/]+) in (\((?:'(?:[^']|'')*'|[^()'])*\))`;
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
    if (operator === 'gt') return order > 0;
    if (operator === 'ge') return order >= 0;
    return operator === 'lt' ? order < 0 : order <= 0;
  };

const toMembership = (path: string, list: string): Predicate => {
  const values = [...list.slice(1, -1).matchAll(new RegExp(MEMBER, 'g'))];
  const isOneOf = values.map(([, text, word]) => toComparison(path, 'eq', text, word));
  return (row) => isOneOf.some((isMatch) => isMatch(row));
};

/** A choice is only the same or not, and an id is not a text. */
function refuse(kind: StrictKind | undefined, operator: string, isText: boolean): void {
  const isEquality = operator === 'eq' || operator === 'ne';
  if (kind === 'choice' && !isEquality) throw new RefusedFilter(`${operator} on a choice`);
  if (kind === 'id' && isText) throw new RefusedFilter('A text for an id');
}

/**
 * Comparisons and `contains`, joined with `and`, `or` and brackets.
 *
 * @throws RefusedFilter for what the server does not answer.
 */
export function toPredicate(filter: string, findKind: FindKind = () => undefined): Predicate {
  const pattern = `${CONTAINS}|${ANY}|${COMPARISON}|${IN}|${TOKEN}`;
  const tokens = [...filter.matchAll(new RegExp(pattern, 'g'))];
  const next = () => tokens[0]?.at(-1);

  const readTerm = (): Predicate => {
    const token = tokens.shift();
    if (!token) return () => true;
    const [, inPath, inText, list, , member, anyText, anyWord, ...rest] = token;
    const [path, operator, text, word, listPath, values, opens] = rest;
    if (opens) {
      const inside = readOr();
      tokens.shift();
      return inside;
    }
    if (inPath) {
      refuse(findKind(inPath), 'contains', true);
      return toContains(inPath, inText);
    }
    if (path) {
      refuse(findKind(path), operator, text !== undefined);
      return toComparison(path, operator, text, word);
    }
    if (listPath) {
      refuse(findKind(listPath), 'in', values.includes("'"));
      return toMembership(listPath, values);
    }
    refuse(findKind(`${list}/${member}`), 'eq', anyText !== undefined);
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
