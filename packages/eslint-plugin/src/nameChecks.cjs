'use strict';

const { sayWhatToWrite } = require('./closest.cjs');

const EMPTY = 'the value is always empty';
const keysOf = (part) => Object.keys(part ?? {});
const PARTS = {
  apps: { kind: 'app', effect: 'there is nothing to show' },
  dashboards: { kind: 'dashboard', effect: 'the page has nothing to show' },
};

/**
 * Checks of one name each, that report it when the manifest does not have it. Without a manifest
 * the first name is reported as not checked, so that nobody thinks that all is well.
 */
function makeNameChecks(context, { names, problem }) {
  if (!names) return makeUnchecked(context, problem);
  const report = (node, messageId, data) => context.report({ node, messageId, data });
  const find = (entityName) =>
    entityName === undefined ? undefined : names.findEntity(entityName);

  const reportField = (node, name, entity, effect) =>
    report(node, 'field', {
      name,
      effect,
      entity: entity.logicalName,
      hint: sayWhatToWrite(
        names.suggestField(entity, name),
        names.attributes(entity).map(({ logicalName }) => logicalName),
      ),
    });

  /** Without the entity only a name that is right for no record, and is the key of an attribute. */
  const checkMistakenKey = (node, name) => {
    const found = names.findMistakenKey(name);
    if (!found) return;
    const { entity, logicalName } = found;
    report(node, 'field', {
      name,
      effect: EMPTY,
      entity: entity.logicalName,
      hint: sayWhatToWrite(logicalName, []),
    });
  };

  const checkPartOf = (entityName, part, { kind, effect }) => {
    const entity = find(entityName);
    return (node, name) => {
      if (!entity || keysOf(entity[part]).includes(name)) return;
      const all = keysOf(entity[part]);
      const hint = sayWhatToWrite(names.suggest(name, all), all);
      report(node, 'part', { where: `'${entity.logicalName}'`, kind, name, effect, hint });
    };
  };

  return {
    entity(node, name) {
      if (names.findEntity(name)) return;
      const all = names.entities.map(({ logicalName }) => logicalName);
      report(node, 'entity', { name, hint: sayWhatToWrite(names.suggest(name, all), all) });
    },
    /** A name that must be the logical name, letter by letter. */
    value(node, name, entityName, effect = EMPTY) {
      const entity = find(entityName);
      if (entity) {
        if (!names.hasValue(entity, name)) reportField(node, name, entity, effect);
      } else if (entityName === undefined) checkMistakenKey(node, name);
    },
    /** A name that `findField` or the server reads, which do not look at the case. */
    anyCase(node, name, entityName, effect = EMPTY) {
      const entity = find(entityName);
      if (!entity || names.findField(entity, name)) return;
      if (!names.hasValue(entity, name.toLowerCase())) reportField(node, name, entity, effect);
    },
    /** An id that is `given` to the record behind a lookup, or a value `compared` with it. */
    recordBehind(node, name, entityName, messageId) {
      const entity = find(entityName);
      const lookup = entity && names.findLookupTo(entity, name);
      if (lookup) report(node, messageId, { name, field: lookup.logicalName });
    },
    column(node, key, entityName, viewName) {
      const entity = find(entityName);
      const entities = entity ? [entity] : names.entities;
      if (entityName !== undefined && !entity) return;
      const inView = viewName === undefined ? undefined : entity?.views?.[viewName]?.columns;
      const keys = inView && keysOf(inView);
      if (keys ? keys.includes(key) : entities.some((one) => names.findColumn(one, key))) return;
      const all = keys ?? (entity ? names.attributes(entity).map((one) => one.key) : []);
      const suggestion = entities.map((one) => names.suggestColumn(one, key, keys)).find(Boolean);
      // A list from elsewhere can have columns of its own.
      if (!entity && !suggestion) return;
      const owner = entity ? `'${entity.logicalName}'` : 'The manifest';
      const where = keys ? `The view '${viewName}' of ${owner}` : owner;
      report(node, 'column', { where, name: key, hint: sayWhatToWrite(suggestion, all) });
    },
    view(node, name, entityName) {
      const effect = 'the first view is shown instead';
      checkPartOf(entityName, 'views', { kind: 'view', effect })(node, name);
    },
    form(node, name, entityName) {
      const effect = 'the form is empty';
      checkPartOf(entityName, 'forms', { kind: 'form', effect })(node, name);
    },
    /** One of the `apps` or `dashboards`. */
    part(node, name, part) {
      const all = keysOf(names.manifest[part]);
      if (all.includes(name)) return;
      const hint = sayWhatToWrite(names.suggest(name, all), all);
      report(node, 'part', { where: 'The manifest', name, hint, ...PARTS[part] });
    },
  };
}

function makeUnchecked(context, problem) {
  let isReported = false;
  const check = (node) => {
    if (isReported) return;
    isReported = true;
    context.report({ node, messageId: 'unchecked', data: { problem } });
  };
  const ignore = () => {};
  // `value`, `anyCase` and `column` also get names that have nothing to do with the manifest.
  return {
    ...{ entity: check, view: check, form: check, part: check },
    ...{ value: ignore, anyCase: ignore, column: ignore, recordBehind: ignore },
  };
}

module.exports = { makeNameChecks };
