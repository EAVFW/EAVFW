import type { AddedRecords as AddedRecordsState } from '../hooks/useAddedRecords';
import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { formatValue } from '../model/formatValue';

export interface AddedRecordsProps {
  /** Says which columns there are. */
  list: RecordListState;
  added: AddedRecordsState;
  /** Fill in one of them again. */
  onOpen: (index: number) => void;
}

/** Records that are saved together with the one they belong to. They can be changed or dropped. */
export function AddedRecords({ list, added, onOpen }: AddedRecordsProps) {
  const { kit, model, preset, texts } = useEav();
  const { entity, columns } = list;
  const toText = (record: object, { field }: (typeof columns)[number]) =>
    formatValue(model, field, { id: '', ...record }, texts, preset.cellFormat);
  const plain = { icon: null, sort: null, filterHint: null };
  return (
    <kit.Table
      label={texts.savedTogether(model.title(entity, true))}
      columns={[
        ...columns.map(({ key, label }) => ({ key, label, isNumeric: false, ...plain })),
        { key: '$remove', label: texts.remove, isNumeric: false, ...plain },
      ]}
      rows={added.records.map((record, index) => ({
        id: String(index),
        label: columns.length > 0 ? toText(record, columns[0]) : '',
        href: '',
        cells: [
          ...columns.map((column) => ({
            key: column.key,
            content: toText(record, column),
            href: null,
          })),
          {
            key: '$remove',
            content: texts.remove,
            href: null,
            node: (
              <kit.Button disabled={added.isSaving} onClick={() => added.remove(index)}>
                {texts.remove}
              </kit.Button>
            ),
          },
        ],
      }))}
      onSort={null}
      columnPanel={null}
      selection={null}
      openOn={preset.openRowOn}
      onOpen={(id) => !added.isSaving && onOpen(Number(id))}
      onNavigate={() => undefined}
      isLoading={false}
      loadingLabel={texts.loading}
      emptyText={texts.noRecords}
      fillsHeight={false}
      pager={null}
    />
  );
}
