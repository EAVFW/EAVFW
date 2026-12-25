import type { ColumnModel, FieldModel, FormModel } from './types';

/** A form that is not in the manifest. */
export const oneTab = (title: string, columns: ColumnModel[]): FormModel => ({
  name: null,
  tabs: [{ key: 'default', title, visibleOnCreate: true, columns, settings: {} }],
  ribbon: undefined,
  buttons: { save: null, cancel: null },
  settings: {},
});

export const oneSection = (key: string, fields: FieldModel[]): ColumnModel => ({
  key,
  sections: [{ key: 'default', fields, related: [], settings: {} }],
});
