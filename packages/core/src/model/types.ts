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
  /** Several options at once. They are rows of their own, see `useChoices`. */
  | 'choices'
  | 'date'
  | 'datetime'
  | 'time'
  /** The content of a file on the record itself. */
  | 'file'
  | 'lookup'
  /** One of several lookups, one for each kind of record. See `FieldModel.targets`. */
  | 'polylookup'
  /** An object with fields of its own, see `FieldModel.parts`. Only in what a schema asks for. */
  | 'group'
  /** Any number of those. */
  | 'list'
  | 'unsupported';

/** What a text stands for, when it is more than a text. */
export type TextFormat = 'email' | 'tel' | 'url' | 'html' | 'id';

/** An entry as it is written in the manifest, for what the model does not say. */
export type Settings = Record<string, unknown>;

/** One attribute, resolved for a locale. */
export interface FieldModel {
  /** Key in the manifest, e.g. `Security Role`. */
  key: string;
  /** With the way to it when it is on another record, e.g. `customer/city`. See `readPath`. */
  logicalName: string;
  kind: FieldKind;
  label: string;
  isLabelHidden: boolean;
  description?: string;
  /** Height of a multiline field. */
  rows: number;
  required: boolean;
  readOnly: boolean;
  options: ChoiceOption[];
  format?: TextFormat;
  /** Logical name of the entity a lookup points at. */
  lookupEntity?: string;
  /** The lookups a polymorphic lookup chooses between. Empty for other fields. */
  targets: FieldModel[];
  /** The fields inside a group, or in each of a list. Their names are those of its properties. */
  parts?: FieldModel[];
  /** Custom control named in the manifest. */
  control?: string;
  attribute: AttributeDefinition;
  /** What the form or view says about the attribute. */
  settings: Settings;
}

export interface PointBack {
  /** Finds those that point at a record. OData. */
  getFilter: (recordId: string) => string;
  /** Makes a new one point at it. */
  getStartValues: (recordId: string) => Record<string, string>;
}

/** Records of another entity that point back at this one. */
export interface RelatedModel {
  key: string;
  entityName: string;
  title: string;
  /** How they point at a record. */
  pointBack: PointBack;
  /** Logical name of the lookup they do it with. */
  lookupName: string;
  viewName?: string;
  filter?: string;
  /** Settings for the commands of this list. The view's are used when it has none. */
  ribbon?: unknown;
}

export interface SectionModel {
  key: string;
  title?: string;
  fields: FieldModel[];
  related: RelatedModel[];
  /** Inside the section, with sections of their own. */
  columns?: ColumnModel[];
  settings: Settings;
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
  settings: Settings;
}

export interface FormModel {
  /** Null when the entity has no form and gets a default one. */
  name: string | null;
  tabs: TabModel[];
  /** The manifest's settings for the standard commands. */
  ribbon: unknown;
  /** Words for the buttons when the form is shown in a dialog. */
  buttons: { save: string | null; cancel: string | null };
  settings: Settings;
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
