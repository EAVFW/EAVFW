import type { AttributeDefinition } from '@eavfw/manifest';

/** What a value is, independent of how a UI kit shows it. */
export type FieldKind =
  | 'text'
  | 'multiline'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'choice'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'unsupported';

export interface ChoiceOption {
  value: number;
  label: string;
}

/** One attribute, resolved for a locale. */
export interface FieldModel {
  /** Key in the manifest, e.g. `Security Role`. */
  key: string;
  logicalName: string;
  kind: FieldKind;
  label: string;
  description?: string;
  required: boolean;
  readOnly: boolean;
  options: ChoiceOption[];
  /** Logical name of the entity a lookup points at. */
  lookupEntity?: string;
  /** Custom control named in the manifest. */
  control?: string;
  attribute: AttributeDefinition;
}

/** Records of another entity that point back at this one. */
export interface RelatedModel {
  key: string;
  entityName: string;
  title: string;
  /** Lookup attribute on the related entity holding this record's id. */
  lookupName: string;
  viewName?: string;
  filter?: string;
}

export interface SectionModel {
  key: string;
  title?: string;
  fields: FieldModel[];
  related: RelatedModel[];
}

export interface ColumnModel {
  key: string;
  sections: SectionModel[];
}

export interface TabModel {
  key: string;
  title: string;
  columns: ColumnModel[];
}

export interface FormModel {
  name: string;
  tabs: TabModel[];
  /** Manifest features this form uses that the core does not implement yet. */
  unsupported: string[];
}

export interface ListColumnModel {
  key: string;
  field: FieldModel;
  label: string;
  isPrimary: boolean;
}

export interface NavigationItem {
  entityName: string;
  title: string;
}

export interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}
