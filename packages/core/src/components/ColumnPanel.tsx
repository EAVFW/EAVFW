import { useId, useState } from 'react';

import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { buildColumnFilter, getOperators, needsValue } from '../model/filterModel';
import type { ColumnFilter, FilterOperator } from '../model/filterModel';
import { toCulture } from '../model/formatValue';
import type { ListColumnModel } from '../model/types';
import type { FieldProps } from '../kit';
import { getDateTexts } from './dateTexts';

export interface ColumnPanelProps {
  column: ListColumnModel;
  list: RecordListState;
  onClose: () => void;
}

/** Sort by a column and filter it. Opens with the filter that is active. */
export function ColumnPanel({ column, list, onClose }: ColumnPanelProps) {
  const { kit, model, texts } = useEav();
  const words = texts.commands;
  const operators = getOperators(column.field.kind);
  const [filter, setFilter] = useState<ColumnFilter>(
    list.filters[column.key] ?? { operator: operators[0], value: null },
  );
  const [errors, setErrors] = useState<string[]>([]);

  const sortBy = (descending: boolean) => {
    list.setSort({ logicalName: column.field.logicalName, descending });
    onClose();
  };
  const apply = () => {
    const built = buildColumnFilter(model, column.field, filter);
    if (!built.ok) {
      setErrors([texts[built.reason]]);
      return;
    }
    list.setFilter(column.key, built.filter ? filter : null);
    onClose();
  };
  const clear = () => {
    list.setFilter(column.key, null);
    onClose();
  };
  const change = (next: Partial<ColumnFilter>) => {
    setErrors([]);
    setFilter({ ...filter, ...next });
  };
  return (
    <kit.Stack direction="column" align="between">
      <kit.Stack direction="row" align="start">
        <kit.Button onClick={() => sortBy(false)}>{words.sortAscending}</kit.Button>
        <kit.Button onClick={() => sortBy(true)}>{words.sortDescending}</kit.Button>
      </kit.Stack>
      <kit.Picker
        label={words.operator}
        isLabelHidden={false}
        options={operators.map((key) => ({ key, label: words[key] }))}
        selectedKey={filter.operator}
        onSelect={(key) => change({ operator: key as FilterOperator })}
      />
      {needsValue(filter.operator) && (
        <FilterValue
          column={column}
          value={filter.value}
          errors={errors}
          onChange={(value) => change({ value })}
        />
      )}
      <kit.Stack direction="row" align="start">
        <kit.Button intent="primary" onClick={apply}>
          {words.apply}
        </kit.Button>
        <kit.Button onClick={clear}>{words.clearFilter}</kit.Button>
      </kit.Stack>
    </kit.Stack>
  );
}

interface FilterValueProps {
  column: ListColumnModel;
  value: ColumnFilter['value'];
  errors: string[];
  onChange: (value: ColumnFilter['value']) => void;
}

function FilterValue({ column, value, errors, onChange }: FilterValueProps) {
  const { kit, model, texts } = useEav();
  const { field } = column;
  const id = useId();
  const props = <T extends string | number>(): FieldProps<T> => ({
    id,
    label: texts.commands.value,
    isLabelHidden: false,
    description: null,
    placeholder: null,
    required: false,
    readOnly: false,
    errors,
    value: value as T | null,
    onChange,
  });
  switch (field.kind) {
    case 'integer':
    case 'decimal':
      return <kit.NumberField {...props<string>()} integer={field.kind === 'integer'} />;
    case 'choice':
      return (
        <kit.ChoiceField {...props<number>()} placeholder={texts.choose} options={field.options} />
      );
    case 'boolean':
      return (
        <kit.ChoiceField
          {...props<number>()}
          placeholder={texts.choose}
          options={[
            { value: 1, label: texts.yes },
            { value: 0, label: texts.no },
          ]}
        />
      );
    case 'date':
    case 'datetime':
      return (
        <kit.DateField
          {...props<string>()}
          withTime={false}
          culture={toCulture(model.locale)}
          texts={getDateTexts(texts)}
        />
      );
    default:
      return <kit.TextField {...props<string>()} />;
  }
}
