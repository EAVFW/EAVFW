'use strict';

const COMPARED = /(?<![\w/$@'.])([A-Za-z_]\w*)(?:\/\w+)*\s+(?:eq|ne|gt|ge|lt|le|in)\b/g;
const SEARCHED = /\b(?:contains|startswith|endswith)\(\s*([A-Za-z_]\w*)/g;

/**
 * The attributes an OData filter names, e.g. `stage` in `stage eq 0`. None when it looks inside a
 * list with `any` or `all`, as the names there belong to another entity.
 */
function getFilterNames(filter) {
  const text = filter.replace(/'(?:[^']|'')*'/g, "''");
  if (/\/(?:any|all)\(/.test(text)) return [];
  const names = [COMPARED, SEARCHED].flatMap((pattern) =>
    [...text.matchAll(pattern)].map(([, name]) => name),
  );
  return [...new Set(names)].filter((name) => !['null', 'true', 'false'].includes(name));
}

module.exports = { getFilterNames };
