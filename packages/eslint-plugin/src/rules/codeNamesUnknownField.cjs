'use strict';

const {
  UNKNOWN,
  getCallee,
  getProperty,
  getPropertyName,
  getText,
  getWholeText,
  unwrap,
  usesEavfw,
} = require('../code.cjs');
const { isId } = require('../ids.cjs');
const { getManifest } = require('../manifest.cjs');
const { makeNameChecks } = require('../nameChecks.cjs');
const { getComparedNames, getFilterNames } = require('../odata.cjs');
const { isCalledRecord, isModel, makeTrace } = require('../trace.cjs');

/** Functions that take one object which names an entity and what belongs to it. */
const WITH_OPTIONS = [
  ...['useRecordList', 'useRecordForm', 'useRecordCount', 'useLookup'],
  ...['saveRecord', 'deleteRecords'],
];
/** Functions whose first argument is an entity. */
const WITH_ENTITY = ['useDelete', 'listUrl', 'recordUrl', 'createUrl'];

const NOT_SAVED = 'the value is not saved';
const NO_ANSWER = 'the server cannot filter by it';

const propertiesOf = (object) =>
  object?.type === 'ObjectExpression'
    ? object.properties.filter(({ type }) => type === 'Property')
    : [];

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'Names in the code must be in the manifest of the app' },
    schema: [],
    messages: {
      entity:
        "The manifest has no entity '{{name}}'. {{hint}} If it should be there, add it to manifest.json first, and run 'dotnet eavfw generate'.",
      field:
        "'{{entity}}' has no field with the logical name '{{name}}' in manifest.g.json, so {{effect}}. {{hint}} If the field should be there, add it to manifest.json first, and run 'dotnet eavfw generate'.",
      given:
        "'{{name}}' is the record behind the lookup, and this is an id. Write '{{field}}' instead.",
      compared:
        "'{{name}}' is the record behind the lookup, and cannot be compared with a value. Write '{{field}} eq' and an id without quotes, or '{{name}}/' and the logical name of one of its fields.",
      column:
        "{{where}} has no column with the key '{{name}}', so the filter does nothing. {{hint}} If the column should be there, add it to manifest.json first, and run 'dotnet eavfw generate'.",
      part: "{{where}} has no {{kind}} '{{name}}' in manifest.g.json, so {{effect}}. {{hint}} If it should be there, add it to manifest.json first, and run 'dotnet eavfw generate'.",
      unchecked:
        "The names in this file were not checked, because {{problem}}. Run 'dotnet eavfw generate' in the root of the app, or write where the file is in settings.eavfw.manifest in the configuration of ESLint.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    if (!usesEavfw(sourceCode)) return {};
    const manifest = getManifest(context);
    const checks = makeNameChecks(context, manifest);
    const { trace, traceTarget } = makeTrace(sourceCode);
    const read = (node) => getWholeText(sourceCode, node);

    const checkWritten = (node, name, value, entityName, check = checks.value) => {
      check(node, name, entityName, NOT_SAVED);
      if (value && isId(sourceCode, value) === 'yes')
        checks.recordBehind(node, name, entityName, 'given');
    };

    const checkKeys = (object, entityName, check) => {
      for (const property of propertiesOf(unwrap(object))) {
        const name = getPropertyName(property);
        if (name) checkWritten(property.key, name, property.value, entityName, check);
      }
    };

    /** A lookup in a record: `customer` in `order.customer` is a record of its own. */
    const traceLookup = (expression) => {
      const node = unwrap(expression);
      if (node.type !== 'MemberExpression' || !manifest.names) return null;
      const owner = trace(node.object);
      if (owner?.kind !== 'record' || !owner.entityName) return null;
      const { names } = manifest;
      const entity = names.findEntity(owner.entityName);
      const lookup = entity && names.findLookupTo(entity, getPropertyName(node) ?? '');
      const [target, ...others] = lookup ? names.targets(lookup) : [];
      if (!target || others.length > 0) return null;
      return { kind: 'record', entityName: target.logicalName };
    };

    const checkFilter = (node, entityName) => {
      const text = node && getText(sourceCode, node);
      if (!text || text === UNKNOWN) return;
      for (const name of getFilterNames(text)) checks.anyCase(node, name, entityName, NO_ANSWER);
      for (const name of getComparedNames(text))
        checks.recordBehind(node, name, entityName, 'compared');
    };

    /** What `useRecordList({ … })` and `<RecordList … />` have in common. */
    const checkOptions = (get) => {
      const entityName = read(get('entityName'));
      if (entityName !== undefined) checks.entity(get('entityName'), entityName);
      const viewName = read(get('viewName'));
      if (viewName !== undefined) checks.view(get('viewName'), viewName, entityName);
      const formName = read(get('formName'));
      if (formName !== undefined) checks.form(get('formName'), formName, entityName);
      const hidden = read(get('hideColumn'));
      if (hidden !== undefined) checks.value(get('hideColumn'), hidden, entityName);
      checkFilter(get('filter'), entityName);
      checkKeys(get('defaults'), entityName);
      // Of `saveRecord`, which hands them to the server as they are.
      checkKeys(get('values'), entityName, checks.anyCase);
      return { entityName, viewName };
    };

    const checkStart = (start, { entityName, viewName }) => {
      for (const property of propertiesOf(getProperty(start, 'filters'))) {
        const key = getPropertyName(property);
        if (key) checks.column(property.key, key, entityName, viewName);
      }
      checkSort(getProperty(start, 'sort'), entityName);
    };

    function checkSort(sort, entityName) {
      const node = getProperty(sort && unwrap(sort), 'logicalName');
      const name = read(node);
      if (name !== undefined) checks.value(node, name, entityName);
    }

    /** `list.setFilter(…)`, `form.setValues(…)` and the others that a hook gives. */
    const checkMember = (method, owner, [first, second]) => {
      const { entityName, viewName } = owner ?? {};
      const name = read(first);
      if (method === 'setFilter' && name !== undefined) {
        checks.column(first, name, entityName, viewName);
      }
      if (method === 'setValue' && name !== undefined)
        checkWritten(first, name, second, entityName);
      if (owner?.kind !== 'member') return;
      if (method === 'toggleSort' && name !== undefined) checks.value(first, name, entityName);
      if (method === 'setSort') checkSort(first, entityName);
      if (method === 'setValues') checkKeys(first, entityName);
      if (method === 'change') checkKeys(second, entityName);
    };

    const checkModel = (method, [first, second]) => {
      if (method === 'get' || method === 'find') {
        const name = read(first);
        if (name !== undefined) checks.entity(first, name);
      }
      if (method === 'findField') {
        const name = read(second);
        if (name !== undefined) checks.anyCase(second, name, trace(first)?.entityName);
      }
    };

    const checkPattern = (pattern) => {
      const source = traceTarget(pattern);
      if (source?.kind !== 'record') return;
      for (const property of pattern.properties) {
        const name = property.type === 'Property' && getPropertyName(property);
        if (name) checks.value(property.key, name, source.entityName);
      }
    };

    return {
      CallExpression(node) {
        const callee = getCallee(node);
        const { arguments: given } = node;
        const isMember = callee.type === 'MemberExpression';
        const name = isMember ? getPropertyName(callee) : callee.name;
        if (!name || given.length === 0) return;
        if (WITH_OPTIONS.includes(name)) {
          const options = unwrap(given[0]);
          const names = checkOptions((key) => getProperty(options, key));
          checkStart(getProperty(options, 'start'), names);
        } else if (WITH_ENTITY.includes(name)) {
          const entityName = read(given[0]);
          if (entityName === undefined) return;
          checks.entity(given[0], entityName);
          const viewName = name === 'listUrl' ? read(given[1]) : undefined;
          if (viewName !== undefined) checks.view(given[1], viewName, entityName);
          if (name === 'createUrl') checkKeys(given[1], entityName);
        } else if (isMember && isModel(callee.object)) {
          checkModel(name, given);
        } else {
          checkMember(name, trace(callee), given);
        }
      },
      JSXOpeningElement({ attributes }) {
        const get = (name) =>
          attributes.find((one) => one.type === 'JSXAttribute' && one.name.name === name)?.value ??
          undefined;
        checkOptions((key) => (['defaults', 'values'].includes(key) ? undefined : get(key)));
        for (const [prop, part] of [
          ['appName', 'apps'],
          ['dashboardName', 'dashboards'],
        ]) {
          const name = read(get(prop));
          if (name !== undefined) checks.part(get(prop), name, part);
        }
      },
      MemberExpression(node) {
        const name = getPropertyName(node);
        if (!name || (node.parent.type === 'CallExpression' && node.parent.callee === node)) return;
        const owner = trace(node.object) ?? traceLookup(node.object);
        if (owner?.kind === 'record') checks.value(node.property, name, owner.entityName);
        else if (!owner && isCalledRecord(node.object)) checks.value(node.property, name);
      },
      ObjectPattern: checkPattern,
    };
  },
};
