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

function findNames(filter, patterns) {
  const text = filter.replace(/'(?:[^']|'')*'/g, "''");
  if (/\/(?:any|all)\(/.test(text)) return [];
  const names = patterns.flatMap((pattern) => [...text.matchAll(pattern)].map(([, name]) => name));
  return [...new Set(names)].filter((name) => !['null', 'true', 'false'].includes(name));
}

module.exports = { getComparedNames, getFilterNames };
