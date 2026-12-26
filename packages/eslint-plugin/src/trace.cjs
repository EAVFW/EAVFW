'use strict';

const {
  findDefinition,
  getCallee,
  getProperty,
  getPropertyName,
  getWholeText,
  unwrap,
} = require('./code.cjs');

/**
 * What an expression is, when it comes from a hook of `@eavfw/core`.
 *
 * @typedef {object} Traced
 * @property {'list' | 'form' | 'records' | 'record' | 'entity' | 'current' | 'member'} kind
 *   `current` is the open record of `useCurrentRecord`, and `member` anything else a hook gives.
 * @property {string} [entityName] - Left out when the code does not say it.
 * @property {string} [viewName]
 * @property {string} [name] - Of a `member`.
 */

const HOOKS = { useRecordList: 'list', useRecordForm: 'form' };
const PARTS = {
  list: { records: 'records', entity: 'entity' },
  form: { record: 'record', values: 'record', typed: 'record', entity: 'entity' },
  current: { values: 'record' },
};
/** Methods of an array that give records, one record, or call a function with one. */
const GIVE_RECORDS = ['filter', 'slice', 'concat', 'reverse', 'sort', 'toSorted', 'toReversed'];
const GIVE_RECORD = ['find', 'findLast', 'at', 'pop', 'shift'];
const TAKE_RECORD = [
  ...['map', 'flatMap', 'filter', 'forEach', 'some', 'every', 'find', 'findLast'],
  ...['findIndex', 'sort', 'toSorted'],
];

const getMember = (traced, name) => {
  const kind = PARTS[traced.kind]?.[name];
  if (kind) return { ...traced, kind };
  return traced.kind === 'record' ? null : { ...traced, kind: 'member', name };
};

function makeTrace(sourceCode) {
  const readHook = (kind, options) => {
    const read = (name) => getWholeText(sourceCode, getProperty(options, name));
    const entityName = getProperty(options, 'entityName');
    // The form of a wizard, which is not for a record.
    if (entityName?.type === 'Literal' && entityName.value === null) return null;
    return { kind, entityName: read('entityName'), viewName: read('viewName') };
  };

  const traceCall = (node) => {
    const callee = getCallee(node);
    const [first] = node.arguments;
    if (callee.type === 'Identifier') {
      const kind = HOOKS[callee.name];
      if (kind) return first ? readHook(kind, unwrap(first)) : null;
      if (callee.name === 'useRecordChanges') return first ? trace(first) : null;
      return callee.name === 'useCurrentRecord' ? { kind: 'current' } : null;
    }
    if (callee.type !== 'MemberExpression') return null;
    const method = getPropertyName(callee);
    if (isModel(callee.object) && (method === 'get' || method === 'find')) {
      return { kind: 'entity', entityName: getWholeText(sourceCode, first) };
    }
    const owner = trace(callee.object);
    if (owner?.kind !== 'records') return null;
    if (GIVE_RECORDS.includes(method)) return owner;
    return GIVE_RECORD.includes(method) ? { ...owner, kind: 'record' } : null;
  };

  /** `records.map((record) => …)` and `for (const record of records)`. */
  const traceRecordOf = (owner) => {
    const traced = trace(owner);
    return traced?.kind === 'records' ? { ...traced, kind: 'record' } : null;
  };

  const traceParameter = (func, index) => {
    const call = func.parent;
    if (call?.type !== 'CallExpression' || call.arguments[0] !== func) return null;
    const callee = getCallee(call);
    if (callee.type !== 'MemberExpression') return null;
    const method = getPropertyName(callee);
    const isRecord = index === 0 || (index === 1 && /sort/i.test(method ?? ''));
    return isRecord && TAKE_RECORD.includes(method) ? traceRecordOf(callee.object) : null;
  };

  /** What a pattern or a name in a declaration is given. */
  const traceTarget = (target) => {
    const { parent } = target;
    if (parent.type === 'VariableDeclarator') {
      if (parent.init) return trace(parent.init);
      const loop = parent.parent.parent;
      return loop.type === 'ForOfStatement' ? traceRecordOf(loop.right) : null;
    }
    if (/Function/.test(parent.type)) return traceParameter(parent, parent.params.indexOf(target));
    return null;
  };

  const traceIdentifier = (node) => {
    const definition = findDefinition(sourceCode, node);
    if (!definition) return null;
    const { name } = definition;
    if (name.range[0] === node.range[0]) return null;
    // `{ records }`, `{ records: shown }` and `{ records = [] }`.
    const value = name.parent.type === 'AssignmentPattern' ? name.parent : name;
    if (value.parent.type !== 'Property') return traceTarget(name);
    const pattern = value.parent.parent;
    const source = traceTarget(pattern);
    const property = getPropertyName(value.parent);
    if (source && property) return getMember(source, property);
    return property === 'records' ? { kind: 'records' } : null;
  };

  const traceMember = (node) => {
    const name = getPropertyName(node);
    const owner = trace(node.object);
    if (owner?.kind === 'records') {
      return node.computed && name !== 'length' ? { ...owner, kind: 'record' } : null;
    }
    if (owner && name) return getMember(owner, name);
    // A list that comes from somewhere else, such as a property of the component.
    if (name === 'records') return { kind: 'records' };
    // The open record that a script or a check gets.
    return name === 'values' && isCalledRecord(node.object) ? { kind: 'record' } : null;
  };

  /** @returns {Traced | null} */
  function trace(expression) {
    const node = unwrap(expression);
    switch (node?.type) {
      case 'Identifier':
        return traceIdentifier(node);
      case 'MemberExpression':
        return traceMember(node);
      case 'CallExpression':
        return traceCall(node);
      case 'LogicalExpression':
        return trace(node.left);
      default:
        return null;
    }
  }

  return { trace, traceTarget };
}

/** A record from somewhere the code of this file does not show, such as a property. */
function isCalledRecord(expression) {
  const node = unwrap(expression);
  return node.type === 'Identifier' && /^record$|Record$/.test(node.name);
}

/** `model` of `useEav`, by the name everybody gives it. */
function isModel(expression) {
  const node = unwrap(expression);
  if (node.type === 'Identifier') return node.name === 'model';
  return node.type === 'MemberExpression' && getPropertyName(node) === 'model';
}

module.exports = { isCalledRecord, isModel, makeTrace };
