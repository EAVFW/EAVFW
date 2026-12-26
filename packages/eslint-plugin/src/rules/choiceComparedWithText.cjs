'use strict';

const {
  UNKNOWN,
  getCallee,
  getOutcomes,
  getProperty,
  getPropertyName,
  getText,
  getWholeText,
  unwrap,
  usesEavfw,
} = require('../code.cjs');
const { simplify } = require('../closest.cjs');
const { getManifest } = require('../manifest.cjs');
const { getComparedTexts } = require('../odata.cjs');
const { makeTrace } = require('../trace.cjs');

/** Functions that take one object with an `entityName` and a `filter`. */
const WITH_FILTER = ['useRecordList', 'useRecordCount', 'useLookup'];
const NOT_A_TEXT = /^(?:null|\s*-?\d+\s*)$/;

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'A filter compares a choice with the number of the option' },
    schema: [],
    messages: {
      text: "'{{name}}' is a choice, and this compares it with a text. A choice is stored as a number. {{hint}}",
    },
  },
  create(context) {
    const { sourceCode } = context;
    if (!usesEavfw(sourceCode)) return {};
    // Without a manifest, code-names-unknown-field says that nothing was checked.
    const { names } = getManifest(context);
    if (!names) return {};
    const { trace } = makeTrace(sourceCode);
    const read = (node) => getWholeText(sourceCode, node);
    const find = (entityName) => entityName && names.findEntity(entityName);

    const findNumber = (options, text) =>
      options.find(({ texts }) => texts.some((one) => one && simplify(one) === simplify(text)))
        ?.value;

    /** Reports the texts, when the attribute is a choice and one of them is not a number. */
    const check = (node, name, attribute, texts, write) => {
      const options = attribute ? names.options(attribute) : [];
      const isWrong = texts.some((text) => !text.includes(UNKNOWN) && !NOT_A_TEXT.test(text));
      if (options.length === 0 || !isWrong) return;
      const numbers = texts.map((text) => findNumber(options, text));
      const all = options.map(({ key, value }) => `${value} for '${key}'`).join(', ');
      const hint = numbers.includes(undefined)
        ? `The numbers are ${all}.`
        : `Write '${write(numbers)}'.`;
      context.report({ node, messageId: 'text', data: { name, hint } });
    };

    const checkFilter = (node, entityName) => {
      const entity = find(read(entityName));
      const filter = entity && node && getText(sourceCode, node);
      if (!filter) return;
      for (const { path, operator, texts } of getComparedTexts(filter)) {
        const word = operator === 'in' ? 'eq' : operator;
        check(node, path, names.findFiltered(entity, path), texts, (numbers) =>
          numbers.map((number) => `${path} ${word} ${number}`).join(' or '),
        );
      }
    };

    /** The filter of a column: `{ operator: 'equals', value: 0 }`. */
    const checkColumn = (key, entityName, filter) => {
      const entity = find(entityName);
      // Without the entity, only when the column is a choice wherever it is found.
      const attributes = (entity ? [entity] : names.entities).flatMap(
        (one) => names.findColumn(one, key) ?? [],
      );
      if (attributes.some((one) => names.options(one).length === 0)) return;
      for (const outcome of getOutcomes(sourceCode, filter)) {
        const value = getProperty(outcome, 'value');
        const text = read(value);
        if (text) check(value, key, attributes[0], [text], ([number]) => `value: ${number}`);
      }
    };

    const checkStart = (options) => {
      const [start] = getOutcomes(sourceCode, getProperty(options, 'start'));
      const [filters] = getOutcomes(sourceCode, getProperty(start, 'filters'));
      if (filters?.type !== 'ObjectExpression') return;
      const entityName = read(getProperty(options, 'entityName'));
      for (const property of filters.properties) {
        const key = property.type === 'Property' ? getPropertyName(property) : undefined;
        if (key) checkColumn(key, entityName, property.value);
      }
    };

    return {
      CallExpression(node) {
        const callee = getCallee(node);
        const name = callee.type === 'Identifier' ? callee.name : getPropertyName(callee);
        const [first, second] = node.arguments;
        if (WITH_FILTER.includes(name) && first) {
          const options = unwrap(first);
          checkFilter(getProperty(options, 'filter'), getProperty(options, 'entityName'));
          checkStart(options);
        } else if (name === 'setFilter' && second) {
          const key = read(first);
          if (key !== undefined) checkColumn(key, trace(callee)?.entityName, second);
        }
      },
      JSXOpeningElement({ attributes }) {
        const get = (name) =>
          attributes.find((one) => one.type === 'JSXAttribute' && one.name.name === name)?.value ??
          undefined;
        checkFilter(get('filter'), get('entityName'));
      },
    };
  },
};
