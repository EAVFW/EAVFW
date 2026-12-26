'use strict';

const {
  getCallee,
  getOutcomes,
  getProperty,
  getPropertyName,
  getWholeText,
  unwrap,
  usesEavfw,
} = require('../code.cjs');
const { getManifest } = require('../manifest.cjs');
const { makeTrace } = require('../trace.cjs');

const GUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LOOKS_LIKE_ID = /(?:^id|I[dD]|_id)$/;
const LOOKS_LIKE_NAME = /name|label|title|text|search/i;

/** The last name in an expression: `id` in `project.id` and in `String(project.id)`. */
function getLastName(expression) {
  const node = unwrap(expression);
  if (node?.type === 'Identifier') return node.name;
  if (node?.type === 'MemberExpression') return getPropertyName(node) ?? '';
  if (node?.type === 'CallExpression') return getLastName(node.arguments[0]);
  if (node?.type === 'LogicalExpression') return getLastName(node.left);
  return '';
}

/** Whether a value is an id: `yes`, `no`, or `maybe` when the code does not say it. */
function isId(sourceCode, value) {
  const text = getWholeText(sourceCode, value);
  if (text !== undefined) return GUID.test(text) ? 'yes' : 'no';
  const name = getLastName(value);
  if (LOOKS_LIKE_ID.test(name)) return 'yes';
  return LOOKS_LIKE_NAME.test(name) ? 'no' : 'maybe';
}

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'A filter that compares a lookup with an id needs isId: true' },
    schema: [],
    messages: {
      missing:
        'This compares the name of the {{target}} with an id, so it finds nothing. Add isId: true to the filter. If the value is a name after all, write isId: false.',
    },
  },
  create(context) {
    const { sourceCode } = context;
    if (!usesEavfw(sourceCode)) return {};
    const { names } = getManifest(context);
    const { trace } = makeTrace(sourceCode);

    /** The attributes a column can be. More than one when it is not known which list it is in. */
    const findColumns = (key, entityName) => {
      const entity = entityName && names.findEntity(entityName);
      return (entity ? [entity] : names.entities).flatMap(
        (one) => names.findColumn(one, key) ?? [],
      );
    };

    /** What the lookup points at, or null when the filter is right as it is. */
    const findTarget = (key, entityName, value) => {
      const certainty = isId(sourceCode, value);
      if (certainty === 'no') return null;
      const columns = names && key !== undefined ? findColumns(key, entityName) : [];
      if (columns.length === 0) return certainty === 'yes' && !names ? 'record' : null;
      const targets = columns.map((column) => names.targets(column));
      if (targets.some((found) => found.length === 0)) return null;
      return targets[0].map(({ displayName, key: name }) => displayName ?? name).join(' or ');
    };

    const check = (key, entityName, filter) => {
      for (const outcome of getOutcomes(sourceCode, filter)) {
        if (outcome.type !== 'ObjectExpression' || getProperty(outcome, 'isId')) continue;
        if (outcome.properties.some(({ type }) => type === 'SpreadElement')) continue;
        if (getWholeText(sourceCode, getProperty(outcome, 'operator')) !== 'equals') continue;
        const target = findTarget(key, entityName, getProperty(outcome, 'value'));
        if (target) context.report({ node: outcome, messageId: 'missing', data: { target } });
      }
    };

    return {
      CallExpression(node) {
        const callee = getCallee(node);
        const name = callee.type === 'Identifier' ? callee.name : getPropertyName(callee);
        const [first, second] = node.arguments;
        if (name === 'setFilter' && second) {
          check(getWholeText(sourceCode, first), trace(callee)?.entityName, second);
        }
        if (name !== 'useRecordList' || !first) return;
        const options = unwrap(first);
        const [start] = getOutcomes(sourceCode, getProperty(options, 'start'));
        const [filters] = getOutcomes(sourceCode, getProperty(start, 'filters'));
        if (filters?.type !== 'ObjectExpression') return;
        const entityName = getWholeText(sourceCode, getProperty(options, 'entityName'));
        for (const property of filters.properties) {
          if (property.type !== 'Property') continue;
          check(getPropertyName(property), entityName, property.value);
        }
      },
    };
  },
};
