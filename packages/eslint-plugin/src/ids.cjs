'use strict';

const { getPropertyName, getWholeText, unwrap } = require('./code.cjs');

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

module.exports = { isId };
