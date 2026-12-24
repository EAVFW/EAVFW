import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { KindControl } from '../fields/KindControl';
import { readSchema } from '../fields/schemaField';
import type { FieldProps } from '../kit';
import { HTML_EDITORS } from '../model/builtInControls';
import type { FieldModel } from '../model/types';
import { Registered } from './Registered';

export interface RecordFieldProps {
  /** Makes the field's id unique on the page. */
  idBase: string;
  field: FieldModel;
  state: RecordFormState;
}

/** The app's own control for a field, or else the usual one for its kind. */
export function RecordField({ idBase, field: given, state }: RecordFieldProps) {
  const { extensions, texts } = useEav();
  const schema = readSchema(given);
  const field = schema?.field ?? given;
  const name = field.logicalName;
  const stored = state.values[name] ?? null;
  const props = <T,>(): FieldProps<T> => ({
    id: `${idBase}-${name}`,
    label: field.label,
    isLabelHidden: field.isLabelHidden,
    description: field.description
      ? { text: field.description, buttonLabel: texts.about(field.label) }
      : null,
    placeholder: field.attribute.readonly ? texts.calculatedOnSave : null,
    required: field.required,
    readOnly: field.readOnly,
    errors: state.errors.fields[name] ?? [],
    value: (schema ? schema.toShown(stored) : stored) as T | null,
    onChange: (next) => state.setValue(field, schema ? schema.toStored(next) : next),
  });
  const controls = extensions.controls ?? {};
  const names = field.format === 'html' ? [field.control, ...HTML_EDITORS] : [field.control];
  const known = names.find((control) => control && controls[control]);
  const Control = known && controls[known];
  if (Control) {
    return (
      <Registered>
        <Control {...props<unknown>()} field={field} values={state.values} />
      </Registered>
    );
  }
  return <KindControl getProps={() => ({ field, state, shared: props() })} />;
}
