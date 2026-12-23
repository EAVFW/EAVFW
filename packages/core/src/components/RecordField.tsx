import type { IRecord } from '@eavfw/manifest';

import { useLookup } from '../data/useLookup';
import { useEav } from '../EavProvider';
import type { FieldProps } from '../kit';
import { getNavigationName } from '../model/EntityModel';
import type { FieldModel } from '../model/types';

export interface RecordFieldProps {
  entityName: string;
  field: FieldModel;
  values: Record<string, unknown>;
  errors: string[];
  onChange: (logicalName: string, value: unknown) => void;
}

/** Pick the kit's control for a field. */
export function RecordField({ entityName, field, values, errors, onChange }: RecordFieldProps) {
  const { kit, controls, texts } = useEav();
  const value = values[field.logicalName] ?? null;
  const props = <T,>(): FieldProps<T> => ({
    id: `${entityName}_${field.logicalName}`,
    label: field.label,
    description: field.description,
    required: field.required,
    readOnly: field.readOnly,
    errors,
    value: value as T | null,
    onChange: (next) => onChange(field.logicalName, next),
  });

  if (field.control) {
    const Custom = controls[field.control];
    if (Custom) return <Custom {...props<unknown>()} field={field} values={values} />;
    return <Missing name={field.control} label={field.label} />;
  }

  switch (field.kind) {
    case 'text':
      return <kit.TextField {...props<string>()} />;
    case 'multiline':
      return <kit.MultilineField {...props<string>()} />;
    case 'integer':
    case 'decimal':
      return <kit.NumberField {...props<number>()} integer={field.kind === 'integer'} />;
    case 'boolean':
      return <kit.BooleanField {...props<boolean>()} />;
    case 'choice':
      return (
        <kit.ChoiceField {...props<number>()} options={field.options} placeholder={texts.choose} />
      );
    case 'date':
    case 'datetime':
      return <kit.DateField {...props<string>()} withTime={field.kind === 'datetime'} />;
    case 'lookup':
      return (
        <LookupControl
          {...props<string>()}
          entityName={field.lookupEntity!}
          selected={values[getNavigationName(field.logicalName)] as IRecord | null | undefined}
        />
      );
    case 'unsupported':
      return <Missing name={field.logicalName} label={field.label} />;
    default: {
      const unhandled: never = field.kind;
      throw new Error(`Unhandled field kind ${String(unhandled)}`);
    }
  }
}

/** A gap must be visible: a silently missing field looks like missing data. */
function Missing({ name, label }: { name: string; label: string }) {
  const { kit, texts } = useEav();
  return (
    <kit.Message intent="warning" title={label}>
      {texts.missingControl} {name}
    </kit.Message>
  );
}

function LookupControl({
  entityName,
  selected,
  ...props
}: FieldProps<string> & { entityName: string; selected?: IRecord | null }) {
  const { kit, model, texts } = useEav();
  const lookup = useLookup(entityName, props.value ?? undefined, selected);
  return (
    <kit.LookupField
      {...props}
      selectedLabel={lookup.selectedLabel}
      options={lookup.options}
      isLoading={lookup.isLoading}
      isOpen={lookup.isOpen}
      onOpenChange={lookup.setIsOpen}
      search={lookup.search}
      onSearch={lookup.setSearch}
      onSelect={(option) => {
        if (option) lookup.remember(option);
        lookup.setSearch('');
        lookup.setIsOpen(false);
        props.onChange(option?.id ?? null);
      }}
      texts={{
        search: texts.search(model.title(model.get(entityName), true)),
        clear: texts.clear,
        empty: lookup.error ? texts.notLoaded : texts.empty,
        loading: texts.loading,
        choose: texts.choose,
      }}
    />
  );
}
