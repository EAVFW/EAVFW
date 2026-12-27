'use strict';

const {
  UNKNOWN,
  findVariable,
  getCallee,
  getOutcomes,
  getPropertyName,
  getProperty,
  getText,
} = require('../code.cjs');

const ORIGIN = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/;
const OWN_API = new RegExp(`^(?:/api(?:[/?${UNKNOWN}]|$)|api/)`);
/** Behind an address that is only known when the code runs, which can be that of another system. */
const BEHIND_BASE = new RegExp(`^${UNKNOWN}(?:/api)?/(?:entities|workflows|workflowruns)(?:/|$)`);
const GLOBALS = ['window', 'globalThis', 'self'];

const withoutOrigin = (text) => text.replace(ORIGIN, '');
const isApi = (text) => OWN_API.test(withoutOrigin(text)) || BEHIND_BASE.test(text);

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'Read and save records with the hooks of @eavfw/core' },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      call: "Do not call the API yourself. Use useRecordList to read, useRecordForm or useRecordChanges to save, and useDelete to delete. They check by the manifest and update what is on the page. Only '/.auth/me' may be fetched. An endpoint the app has made itself goes in the option 'allow' of this rule.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    const { allow = [] } = context.options[0] ?? {};

    const isGlobal = (node, name) =>
      node.type === 'Identifier' &&
      node.name === name &&
      !findVariable(sourceCode, node)?.defs.length;

    /** `axios`, `axios.get` and what `axios.create()` gives. */
    const isAxios = (node) => {
      const [callee] = getOutcomes(sourceCode, node);
      if (callee?.type === 'Identifier') return callee.name === 'axios';
      if (callee?.type === 'MemberExpression') return isAxios(callee.object);
      return callee?.type === 'CallExpression' && isAxios(getCallee(callee));
    };

    const isRequest = (callee) => {
      if (isGlobal(callee, 'fetch') || isAxios(callee)) return true;
      if (callee.type === 'Identifier') return callee.name === 'useSWR';
      return (
        callee.type === 'MemberExpression' &&
        GLOBALS.some((name) => isGlobal(callee.object, name)) &&
        getPropertyName(callee) === 'fetch'
      );
    };

    /** The addresses in the first argument, also in `new URL(…)`, `{ url: … }` and `() => …`. */
    const getAddresses = (node) =>
      getOutcomes(sourceCode, node).flatMap((one) => {
        if (one.type === 'NewExpression') return getAddresses(one.arguments[0]);
        if (one.type === 'ObjectExpression') return getAddresses(getProperty(one, 'url'));
        if (one.type === 'ArrayExpression') return getAddresses(one.elements[0]);
        if (one.type === 'ArrowFunctionExpression') return getAddresses(one.body);
        return [getText(sourceCode, one)];
      });

    const isAllowed = (text) => allow.some((start) => withoutOrigin(text).startsWith(start));

    return {
      CallExpression(node) {
        if (!node.arguments[0] || !isRequest(getCallee(node))) return;
        const isWrong = getAddresses(node.arguments[0]).some(
          (text) => isApi(text) && !isAllowed(text),
        );
        if (isWrong) context.report({ node, messageId: 'call' });
      },
    };
  },
};
