import type { AttributeDefinition } from '@eavfw/manifest';

import type { ChoiceOption, IconName } from '../kit';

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

/** One attribute, resolved for a locale. */
export interface FieldModel {
  /** Key in the manifest, e.g. `Security Role`. */
  key: string;
  logicalName: string;
  kind: FieldKind;
  label: string;
  isLabelHidden: boolean;
  description?: string;
  /** Shown while the field is empty; null when there is nothing to say. */
  placeholder: string | null;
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
  /** False: left out until the record is saved the first time. */
  visibleOnCreate: boolean;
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
  icon: IconName | null;
  /** From the view; null when it does not sort by this column. */
  defaultSort: 'ascending' | 'descending' | null;
}
