'use strict';

/** Reading code without running it: what a name stands for, and the text in an expression. */

const WRAPPERS = {
  TSAsExpression: 'expression',
  TSNonNullExpression: 'expression',
  TSSatisfiesExpression: 'expression',
  ChainExpression: 'expression',
  AwaitExpression: 'argument',
  JSXExpressionContainer: 'expression',
};

function unwrap(node) {
  let inner = node;
  while (inner && WRAPPERS[inner.type]) inner = inner[WRAPPERS[inner.type]];
  return inner;
}

function findVariable(sourceCode, identifier) {
  for (let scope = sourceCode.getScope(identifier); scope; scope = scope.upper) {
    const variable = scope.set.get(identifier.name);
    if (variable) return variable;
  }
  return undefined;
}

/** The one place a variable gets its value. Undefined for one that is set again or from outside. */
function findDefinition(sourceCode, identifier) {
  const variable = findVariable(sourceCode, identifier);
  if (variable?.defs.length !== 1) return undefined;
  const isSetAgain = variable.references.some((one) => one.isWrite() && !one.init);
  return isSetAgain ? undefined : variable.defs[0];
}

const isInside = (node, outer) =>
  node.range[0] >= outer.range[0] && node.range[1] <= outer.range[1];

/** Follows `const a = b` to what is on the right, for as long as it is that simple. */
function resolveNode(sourceCode, node) {
  let current = unwrap(node);
  for (let steps = 0; current?.type === 'Identifier' && steps < 10; steps++) {
    const definition = findDefinition(sourceCode, current);
    if (definition?.type !== 'Variable' || definition.node.id.type !== 'Identifier') break;
    const { init } = definition.node;
    // `var a = a || {}` would go round for ever.
    if (!init || isInside(current, init)) break;
    current = unwrap(init);
  }
  return current;
}

/** Every value an expression can have: both sides of `a ? b : c`, `a ?? b` and `a && b`. */
function getOutcomes(sourceCode, node) {
  const resolved = resolveNode(sourceCode, node);
  if (!resolved) return [];
  if (resolved.type === 'ConditionalExpression') {
    return [resolved.consequent, resolved.alternate].flatMap((one) => getOutcomes(sourceCode, one));
  }
  if (resolved.type === 'LogicalExpression') {
    return [resolved.left, resolved.right].flatMap((one) => getOutcomes(sourceCode, one));
  }
  return [resolved];
}

/** Stands for a part of a text that is only known when the code runs. */
const UNKNOWN = '\u0000';

/** The text of an expression, with `UNKNOWN` for what is not written in the code. */
function getText(sourceCode, node) {
  const resolved = resolveNode(sourceCode, node);
  switch (resolved?.type) {
    case 'Literal':
      return String(resolved.value);
    case 'TemplateLiteral':
      return resolved.quasis
        .map(({ value }, index) =>
          index === 0
            ? value.cooked
            : getText(sourceCode, resolved.expressions[index - 1]) + value.cooked,
        )
        .join('');
    case 'BinaryExpression':
      if (resolved.operator !== '+') return UNKNOWN;
      return getText(sourceCode, resolved.left) + getText(sourceCode, resolved.right);
    default:
      return UNKNOWN;
  }
}

/** The text when all of it is in the code, and otherwise undefined. */
function getWholeText(sourceCode, node) {
  const resolved = node && resolveNode(sourceCode, node);
  if (!resolved || (resolved.type === 'Literal' && typeof resolved.value !== 'string')) {
    return undefined;
  }
  const text = getText(sourceCode, resolved);
  return text.includes(UNKNOWN) ? undefined : text;
}

/** The name of a property as it is written: `a.name`, `a['name']` or `{ name: … }`. */
function getPropertyName({ computed, key, property }) {
  const name = key ?? property;
  if (!computed && name.type === 'Identifier') return name.name;
  return name.type === 'Literal' ? String(name.value) : undefined;
}

/** The value of a property of an object that is written in the code. */
function getProperty(object, name) {
  if (object?.type !== 'ObjectExpression') return undefined;
  return object.properties.find((one) => one.type === 'Property' && getPropertyName(one) === name)
    ?.value;
}

const getCallee = (call) => unwrap(call.callee);

/** Whether a file has anything to do with EAVFW, so that `record` and `list` mean what they do there. */
const usesEavfw = (sourceCode) =>
  sourceCode.ast.body.some(
    ({ type, source }) =>
      type === 'ImportDeclaration' && String(source.value).startsWith('@eavfw/'),
  );

module.exports = {
  UNKNOWN,
  findDefinition,
  findVariable,
  getCallee,
  getOutcomes,
  getProperty,
  getPropertyName,
  getText,
  getWholeText,
  resolveNode,
  unwrap,
  usesEavfw,
};
