import { useRecordList } from '../data/useRecordList';
import type { RecordListOptions } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { formatValue } from '../model/formatValue';

export interface RecordTableProps extends RecordListOptions {
  /** Values a record created from this list starts with. */
  createDefaults?: Record<string, string>;
}

/** Search, table and paging for one entity, without a page around it. */
export function RecordTable({ createDefaults, ...options }: RecordTableProps) {
  const { kit, model, texts, navigation } = useEav();
  const list = useRecordList(options);
  const { entity, columns, sort } = list;
  const name = entity.logicalName;
  const title = model.title(entity, true);
  const linkColumn = columns.find((c) => c.isPrimary) ?? columns[0];
  const open = (id: string) => navigation.navigate(navigation.recordUrl(name, id));

  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
        <div style={{ flex: '1 1 auto', maxWidth: 360 }}>
          <kit.Search label={texts.search(title)} value={list.search} onChange={list.setSearch} />
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <kit.Button
            intent={createDefaults ? 'secondary' : 'primary'}
            onClick={() => navigation.navigate(navigation.createUrl(name, createDefaults))}
          >
            {texts.create}
          </kit.Button>
        </div>
      </div>
      {list.error && (
        <kit.Message intent="error" title={texts.notLoaded}>
          {list.error.message}
        </kit.Message>
      )}
      <kit.Table
        label={title}
        columns={columns.map(({ key, label, field }) => ({
          key,
          label,
          isNumeric: field.kind === 'integer' || field.kind === 'decimal',
        }))}
        rows={list.records.map((record) => ({
          id: record.id,
          href: navigation.recordUrl(name, record.id),
          cells: columns.map((column) => {
            const text = formatValue(model, column.field, record, texts);
            const isLink = column === linkColumn;
            return { key: column.key, isLink, content: text || (isLink ? record.id : '') };
          }),
        }))}
        sort={
          sort && {
            key: columns.find((c) => c.field.logicalName === sort.logicalName)?.key ?? '',
            descending: sort.descending,
          }
        }
        onSort={(key) => {
          const column = columns.find((c) => c.key === key);
          if (column) list.toggleSort(column.field.logicalName);
        }}
        onOpen={open}
        isLoading={list.isLoading}
        emptyText={texts.empty}
      />
      {list.total !== undefined && list.total > list.pageSize && (
        <kit.Pager
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          onPage={list.setPage}
          texts={texts}
        />
      )}
    </>
  );
}
