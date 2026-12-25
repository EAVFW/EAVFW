import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from '../model/EntityModel';
import { getFields } from '../model/formModel';
import type { FieldModel, FormModel } from '../model/types';
import { findLinkedChanges } from '../rules/linkedFields';
import { editField, editFields, editLookupDraft } from './formEdits';
import type { EditsState } from './useEdits';
import type { Values } from './values';

interface EditOptions {
  model: EntityModel;
  entity: EntityDefinition;
  /** What the rules hide included. */
  form: FormModel;
  initial: Values;
  change: EditsState['change'];
  /** Told the logical names of what has changed. */
  onChange: (...names: string[]) => void;
}

/** The ways to change a record in a form. */
export function getEditActions(options: EditOptions) {
  const { model, entity, form, initial, change, onChange } = options;
  return {
    /** Fields that follow this one change with it, see `findLinkedChanges`. */
    setValue: (field: FieldModel, value: unknown) => {
      const linked = findLinkedChanges(getFields(form.tabs), { field, value });
      const changes = [{ field, value }, ...linked];
      onChange(...changes.map((one) => one.field.logicalName));
      change((old) =>
        changes.reduce(
          (edits, one) => editField(edits, initial, one.field, one.value, model.locale),
          old,
        ),
      );
    },
    /** Point a lookup at a new record that is saved together with this one. */
    setDraft: (field: FieldModel, draft: Values) => {
      onChange(field.logicalName);
      change((old) => editLookupDraft(old, field, draft));
    },
    /** Several at once, by logical name, e.g. from a workflow. Other names are kept as they are. */
    setValues: (changes: Values) => {
      onChange(...Object.keys(changes));
      change((old) => editFields(old, initial, model, entity, changes));
    },
  };
}
