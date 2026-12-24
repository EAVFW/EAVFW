import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { CustomControlProps } from '../extensions';
import type { FieldProps } from '../kit';
import { toCulture } from '../model/formatValue';
import { toNumberText } from '../model/numberText';
import type { FieldModel } from '../model/types';
import { getDateTexts } from './dateTexts';
import { LookupControl } from './LookupControl';
import { Missing } from './Missing';
import { Registered } from './Registered';

export interface RecordFieldProps {
  /** Makes the field's id unique on the page. */
  idBase: string;
  field: FieldModel;
  state: RecordFormState;
}

/** Pick the kit's control for a field. */
export function RecordField({ idBase, field, state }: RecordFieldProps) {
  const { kit, model, preset, texts } = useEav();
  const { values, errors, typed } = state;
  const name = field.logicalName;
  const value = values[name] ?? null;
  const calculated = field.attribute.readonly ? texts.calculatedOnSave : null;
  const props = <T,>(): FieldProps<T> => ({
    id: `${idBase}-${name}`,
    label: field.label,
    isLabelHidden: field.isLabelHidden,
    description: field.description
      ? { text: field.description, buttonLabel: texts.about(field.label) }
      : null,
    placeholder: calculated,
    required: field.required,
    readOnly: field.readOnly,
    errors: errors.fields[name] ?? [],
    value: value as T | null,
    onChange: (next) => state.setValue(field, next),
  });

  if (field.control) {
    return (
      <CustomControl {...props<unknown>()} name={field.control} field={field} values={values} />
    );
  }

  switch (field.kind) {
    case 'text':
      return <kit.TextField {...props<string>()} />;
    case 'multiline':
      return <kit.MultilineField {...props<string>()} rows={field.rows} />;
    case 'integer':
    case 'decimal': {
      const stored = typeof value === 'number' ? toNumberText(value, model.locale) : null;
      return (
        <kit.NumberField
          {...props<string>()}
          value={typed[name] ?? stored}
          integer={field.kind === 'integer'}
        />
      );
    }
    case 'boolean':
      return <kit.BooleanField {...props<boolean>()} />;
    case 'choice':
      return (
        <kit.ChoiceField
          {...props<number>()}
          options={field.options}
          placeholder={calculated ?? (preset.showChoiceHint ? texts.choose : null)}
        />
      );
    case 'date':
    case 'datetime':
      return (
        <kit.DateField
          {...props<string>()}
          withTime={field.kind === 'datetime'}
          culture={toCulture(model.locale)}
          texts={getDateTexts(texts)}
        />
      );
    case 'lookup':
      if (!field.lookupEntity) return <Missing name={name} label={field.label} />;
      return (
        <LookupControl
          {...props<string>()}
          field={field}
          entityName={field.lookupEntity}
          state={state}
        />
      );
    case 'unsupported':
      return <Missing name={name} label={field.label} />;
    default: {
      const unhandled: never = field.kind;
      throw new Error(`Unhandled field kind ${String(unhandled)}`);
    }
  }
}

/** The control the app has registered under the name, or a message that there is none. */
function CustomControl({ name, ...props }: CustomControlProps & { name: string }) {
  const Control = useEav().extensions.controls?.[name];
  if (!Control) return <Missing name={name} label={props.label} />;
  return (
    <Registered>
      <Control {...props} />
    </Registered>
  );
}
