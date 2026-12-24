import type { AttributeDefinition, EntityDefinition, ManifestDefinition } from '@eavfw/manifest';

import type { ChoiceOption } from '../kit';
import { getTargets } from './polyLookup';
import type { FieldKind, FieldModel, Settings, TextFormat } from './types';

/** The named entries of a part of the manifest. Empty when the part is missing. */
export const entriesOf = (part: unknown): Array<[string, Settings]> =>
  Object.entries((part ?? {}) as Record<string, Settings | null>).map(([key, entry]) => [
    key,
    entry ?? {},
  ]);

interface TypeInfo {
  name: string;
  props: Record<string, unknown>;
}

/** The manifest spells types both ways: `MultilineText` and `multilinetext`. */
export function getTypeInfo(attribute: AttributeDefinition): TypeInfo {
  const type = attribute.type as unknown;
  if (typeof type === 'string') return { name: type.toLowerCase(), props: {} };
  const props = (type ?? {}) as Record<string, unknown>;
  return { name: String(props.type ?? '').toLowerCase(), props };
}

export function getFieldKind(attribute: AttributeDefinition): FieldKind {
  const { name, props } = getTypeInfo(attribute);
  switch (name) {
    case 'string':
    case 'text':
    case 'guid':
      return 'text';
    case 'multilinetext':
      return 'multiline';
    case 'integer':
      return 'integer';
    case 'decimal':
      return 'decimal';
    case 'boolean':
      return 'boolean';
    case 'choice':
      return 'choice';
    case 'choices':
      return 'choices';
    case 'time':
      return 'time';
    case 'binary':
      return attribute.isRowVersion ? 'unsupported' : 'file';
    case 'date':
      return 'date';
    case 'datetime':
      return 'datetime';
    case 'lookup':
      return props.split || props.inline ? 'unsupported' : 'lookup';
    case 'polylookup':
      return 'polylookup';
    default:
      return 'unsupported';
  }
}

const FORMATS: Record<string, TextFormat> = {
  email: 'email',
  phone: 'tel',
  tel: 'tel',
  url: 'url',
  uri: 'url',
  html: 'html',
};

const toFormatName = (format: unknown): string => String(format).toLowerCase();

/** The manifest spells formats both ways too: `Email` and `email`. */
function getFormat(attribute: AttributeDefinition): TextFormat | undefined {
  const { name, props } = getTypeInfo(attribute);
  return name === 'guid' ? 'id' : FORMATS[toFormatName(props.format)];
}

/** Whether a field shows what the format says. */
export function isKnownFormat(attribute: AttributeDefinition): boolean {
  const { name, props } = getTypeInfo(attribute);
  if (props.format === undefined) return true;
  return name === 'binary' || toFormatName(props.format) in FORMATS;
}

const DEFAULT_ROWS = 2;

type Localized = Record<string, Record<string, unknown> | undefined> | undefined;

/** Read a localized property, falling back to the definition's own value. */
export function localize(
  definition: object | undefined,
  property: string,
  locale: string,
): string | undefined {
  const translated = (definition as { locale?: Localized } | undefined)?.locale?.[locale]?.[
    property
  ];
  const own = (definition as Record<string, unknown> | undefined)?.[property];
  const value = translated ?? own;
  return value === undefined || value === null ? undefined : String(value);
}

function getOptions(attribute: AttributeDefinition, locale: string): ChoiceOption[] {
  const options = getTypeInfo(attribute).props.options;
  if (typeof options !== 'object' || options === null) return [];
  return Object.entries(options).map(([key, option]) => {
    if (typeof option !== 'object' || option === null) return { value: Number(option), label: key };
    const entry = option as Record<string, unknown>;
    return {
      value: Number(entry.value),
      label: localize(entry, 'displayName', locale) ?? (entry.text as string | undefined) ?? key,
    };
  });
}

/** Property holding the expanded record of a lookup: `serverid` → `server`. */
export function getNavigationName(logicalName: string): string {
  return logicalName.endsWith('id') ? logicalName.slice(0, -2) : logicalName;
}

/** Read-only view of a manifest for one locale. */
export class EntityModel {
  private readonly byLogicalName = new Map<string, EntityDefinition>();
  private readonly byKey = new Map<string, EntityDefinition>();

  constructor(
    readonly manifest: ManifestDefinition,
    readonly locale: string,
  ) {
    for (const [key, entity] of Object.entries(manifest.entities)) {
      this.byKey.set(key, entity);
      this.byLogicalName.set(entity.logicalName.toLowerCase(), entity);
    }
  }

  get entities(): EntityDefinition[] {
    return [...this.byLogicalName.values()];
  }

  find(name: string): EntityDefinition | undefined {
    return this.byLogicalName.get(name.toLowerCase()) ?? this.byKey.get(name);
  }

  get(name: string): EntityDefinition {
    const entity = this.find(name);
    if (!entity) throw new Error(`The manifest has no entity named "${name}"`);
    return entity;
  }

  getByCollection(collection: string): EntityDefinition | undefined {
    return this.entities.find((e) => e.collectionSchemaName === collection);
  }

  /** Own attributes, plus those of the base entity for table-per-type. */
  attributes(entity: EntityDefinition): Record<string, AttributeDefinition> {
    const base = entity.TPT ? this.get(entity.TPT).attributes : {};
    return { ...base, ...entity.attributes };
  }

  /** By logical name or schema name, whatever the case. */
  findField(entity: EntityDefinition, name: string): FieldModel | undefined {
    const wanted = name.toLowerCase();
    const found = Object.entries(this.attributes(entity)).find(([, { logicalName, schemaName }]) =>
      [logicalName, schemaName].some((candidate) => candidate?.toLowerCase() === wanted),
    );
    return found && this.field(...found);
  }

  primaryField(entity: EntityDefinition): string {
    const attributes = Object.values(this.attributes(entity));
    return attributes.find((a) => a.isPrimaryField)?.logicalName ?? 'id';
  }

  title(entity: EntityDefinition, plural = false): string {
    const property = plural ? 'pluralName' : 'displayName';
    return localize(entity, property, this.locale) ?? entity.logicalName;
  }

  /** Logical name of the entity a lookup attribute points at. */
  private target(attribute: AttributeDefinition): string | undefined {
    const reference = getTypeInfo(attribute).props.referenceType;
    return reference ? this.find(String(reference))?.logicalName : undefined;
  }

  /** @param overrides - Settings from the form or view that win over the attribute. */
  field(key: string, attribute: AttributeDefinition, overrides: Settings = {}): FieldModel {
    const { props } = getTypeInfo(attribute);
    const kind = getFieldKind(attribute);
    const control = overrides.control as string | { type?: string } | undefined;
    return {
      key,
      logicalName: attribute.logicalName,
      kind,
      label:
        localize(overrides, 'displayName', this.locale) ??
        localize(attribute, 'displayName', this.locale) ??
        attribute.logicalName,
      isLabelHidden: overrides.label === false,
      description: localize(attribute, 'description', this.locale),
      required: overrides.required === true || props.required === true,
      readOnly:
        attribute.readonly === true || overrides.readonly === true || overrides.disabled === true,
      rows: Number(overrides.rows ?? DEFAULT_ROWS),
      options: kind === 'choice' || kind === 'choices' ? getOptions(attribute, this.locale) : [],
      format: getFormat(attribute),
      lookupEntity: kind === 'lookup' ? this.target(attribute) : undefined,
      targets: kind === 'polylookup' ? getTargets(this, attribute) : [],
      control: typeof control === 'object' ? control?.type : control,
      attribute,
      settings: overrides,
    };
  }
}
