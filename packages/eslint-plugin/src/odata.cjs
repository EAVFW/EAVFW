'use strict';

const COMPARED = /(?<![\w/$@'.])([A-Za-z_]\w*)(?:\/\w+)*\s+(?:eq|ne|gt|ge|lt|le|in)\b/g;
/** Without a `/`, and not with null. */
const COMPARED_ALONE = /(?<![\w/$@'.])([A-Za-z_]\w*)\s+(?:eq|ne|in)\s+(?!null\b)/g;
const SEARCHED = /\b(?:contains|startswith|endswith)\(\s*([A-Za-z_]\w*)/g;

/**
 * The attributes an OData filter names, e.g. `stage` in `stage eq 0`. None when it looks inside a
 * list with `any` or `all`, as the names there belong to another entity.
 */
const getFilterNames = (filter) => findNames(filter, [COMPARED, SEARCHED]);

/** Those that are compared with a value themselves, e.g. `stage` but not `company` in `company/name`. */
const getComparedNames = (filter) => findNames(filter, [COMPARED_ALONE]);

const TEXT = /'(?:[^']|'')*'/g;
const VALUE = "(?:'\\d+'|[A-Za-z_]\\w*)";
const WITH_VALUE = new RegExp(
  `(?<![\\w/$@'.])([A-Za-z_]\\w*(?:/\\w+)*)\\s+(eq|ne|gt|ge|lt|le|in)\\s+(${VALUE}|\\([^()]*\\))`,
  'g',
);

/**
 * What a filter compares with a text or a bare word, e.g. `stage` with `Open` in `stage eq 'Open'`
 * and in `stage in ('Open','Won')`. `path` is what stands before it, also `company/kind`.
 *
 * @returns {{ path: string, operator: string, texts: string[] }[]}
 */
function getComparedTexts(filter) {
  if (/\/(?:any|all)\(/.test(filter)) return [];
  const texts = [];
  // The number of each text stands in its place, so that nothing is found inside one.
  const masked = filter.replace(TEXT, (text) => `'${texts.push(text) - 1}'`);
  const read = (value) =>
    value.startsWith("'") ? texts[value.slice(1, -1)].slice(1, -1).replaceAll("''", "'") : value;
  return [...masked.matchAll(WITH_VALUE)].map(([, path, operator, value]) => {
    const values = value.match(new RegExp(VALUE, 'g')) ?? [];
    return { path, operator, texts: values.map(read) };
  });
}

function findNames(filter, patterns) {
  const text = filter.replace(TEXT, "''");
  if (/\/(?:any|all)\(/.test(text)) return [];
  const names = patterns.flatMap((pattern) => [...text.matchAll(pattern)].map(([, name]) => name));
  return [...new Set(names)].filter((name) => !['null', 'true', 'false'].includes(name));
}

module.exports = { getComparedNames, getComparedTexts, getFilterNames };
