'use strict';

const { findClosest, simplify } = require('./closest.cjs');

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const entriesOf = (part) => Object.entries(isObject(part) ? part : {});
const same = (a, b) => String(a ?? '').toLowerCase() === String(b).toLowerCase();

const typeOf = ({ type }) => (isObject(type) ? type : { type });
const typeName = (attribute) => String(typeOf(attribute).type ?? '').toLowerCase();
const isLookup = (attribute) => ['lookup', 'polylookup'].includes(typeName(attribute));

/** The property with the record a lookup points at: `projectid` gives `project`. */
const toNavigationName = (name) => (name.endsWith('id') ? name.slice(0, -2) : name);

/** The names code may use for what is in a complete manifest, found the way `@eavfw/core` does. */
class ManifestNames {
  constructor(manifest) {
    this.manifest = manifest;
    this.entities = entriesOf(manifest.entities).map(([key, entity]) => ({ ...entity, key }));
    if (this.entities.some(({ logicalName }) => !logicalName)) {
      throw new Error("it has no logical names. Is it manifest.json? Run 'dotnet eavfw generate'");
    }
  }

  /** By logical name, whatever the case, or by key. */
  findEntity(name) {
    return (
      this.entities.find(({ logicalName }) => same(logicalName, name)) ??
      this.entities.find(({ key }) => key === name)
    );
  }

  /** Those of the entity, and of the one it is built on. */
  attributes(entity) {
    const base = entity.TPT ? this.findEntity(entity.TPT) : undefined;
    return entriesOf({ ...base?.attributes, ...entity.attributes }).map(([key, attribute]) => ({
      ...attribute,
      key,
    }));
  }

  /** By logical name or schema name, whatever the case, like `model.findField`. */
  findField(entity, name) {
    return this.attributes(entity).find(
      ({ logicalName, schemaName }) => same(logicalName, name) || same(schemaName, name),
    );
  }

  findColumn(entity, key) {
    return this.attributes(entity).find((attribute) => attribute.key === key);
  }

  /** Whether a record can have a value with exactly this name. */
  hasValue(entity, name) {
    if (name === 'id' || name === 'entityName' || /[@$]/.test(name)) return true;
    const isOwn = this.attributes(entity).some(
      (attribute) =>
        attribute.logicalName === name ||
        (isLookup(attribute) && toNavigationName(attribute.logicalName) === name),
    );
    return isOwn || this.isListOfRelated(entity, name);
  }

  /** The lookup with this record behind it: `company` is what `companyid` points at. */
  findLookupTo(entity, name) {
    const attributes = this.attributes(entity);
    if (attributes.some(({ logicalName }) => same(logicalName, name))) return undefined;
    return attributes.find(
      (attribute) => isLookup(attribute) && same(toNavigationName(attribute.logicalName), name),
    );
  }

  /** Records that point at this one are in a list named after them, e.g. `tasks`. */
  isListOfRelated(entity, name) {
    return this.entities.some(
      (other) =>
        name.endsWith(String(other.collectionSchemaName).toLowerCase()) &&
        this.attributes(other).some((attribute) => this.targets(attribute).includes(entity)),
    );
  }

  /** The entities a lookup can point at. Empty when it is not a lookup. */
  targets(attribute) {
    if (!isLookup(attribute)) return [];
    const { referenceType, referenceTypes = [] } = typeOf(attribute);
    const names = typeName(attribute) === 'lookup' ? [referenceType] : referenceTypes;
    return names.map((name) => this.findEntity(String(name))).filter(Boolean);
  }

  /** The attribute a filter names: `stage`, or `company/kind` through the lookup `companyid`. */
  findFiltered(entity, path) {
    const [first, ...rest] = path.split('/');
    if (rest.length === 0) return this.findField(entity, first);
    const lookup = this.findLookupTo(entity, first);
    const [target, ...others] = lookup ? this.targets(lookup) : [];
    if (!target || others.length > 0) return undefined;
    return this.findFiltered(target, rest.join('/'));
  }

  /** The options of a choice, with every text a user or a developer knows them by. */
  options(attribute) {
    if (typeName(attribute) !== 'choice') return [];
    return entriesOf(typeOf(attribute).options).map(([key, option]) => {
      if (!isObject(option)) return { key, value: Number(option), texts: [key] };
      const { value, text, displayName, locale } = option;
      const translated = entriesOf(locale).map(([, words]) => words.displayName);
      return { key, value: Number(value), texts: [key, text, displayName, ...translated] };
    });
  }

  /** The one of `candidates` that was probably meant. */
  suggest(name, candidates) {
    return (
      candidates.find((one) => simplify(one) === simplify(name)) ?? findClosest(name, candidates)
    );
  }

  /** The logical name that was meant: written as the key, or with a small mistake. */
  suggestField(entity, name) {
    const attributes = this.attributes(entity);
    const all = attributes.map(({ logicalName }) => logicalName);
    const meant = attributes.find((attribute) => isWrittenAs(attribute, name));
    return meant?.logicalName ?? findClosest(name, all);
  }

  suggestColumn(entity, name, keys) {
    const attributes = this.attributes(entity).filter(({ key }) => !keys || keys.includes(key));
    const meant = attributes.find((attribute) => isWrittenAs(attribute, name));
    const all = attributes.map(({ key }) => key);
    return meant?.key ?? findClosest(name, all);
  }

  /**
   * For code where the entity is not known: the logical name, when `name` is the key or the schema
   * name of an attribute and no record at all has a value with that name.
   */
  findMistakenKey(name) {
    if (this.entities.some((entity) => this.hasValue(entity, name))) return undefined;
    for (const entity of this.entities) {
      const meant = this.attributes(entity).find((attribute) => isWrittenAs(attribute, name));
      if (meant) return { entity, logicalName: meant.logicalName };
    }
    return undefined;
  }
}

/** `Close Date`, `CloseDate` and `closeDate` all mean the attribute with the key `Close Date`. */
const isWrittenAs = ({ key, schemaName, logicalName }, name) =>
  [key, schemaName, logicalName].some((one) => one && simplify(one) === simplify(name));

module.exports = { ManifestNames };
