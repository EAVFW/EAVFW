import { useState } from 'react';
import type { IRecord } from '@eavfw/manifest';

import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import type { TableRow } from '../kit';
import { formatValue } from '../model/formatValue';
import type { ListColumnModel } from '../model/types';
import { ColumnPanel } from './ColumnPanel';
import { Registered } from './Registered';

export interface RecordTableProps {
  list: RecordListState;
  /** See `TableProps`. */
  fillsHeight: boolean;
}

/** The records of a list with sorting, filters, selection and paging. */
export function RecordTable({ list, fillsHeight }: RecordTableProps) {
  const { kit, model, texts, preset, navigation } = useEav();
  const { entity, columns, sort, filters } = list;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openColumn = columns.find((column) => column.key === openKey);
  const words = texts.commands;
  const name = entity.logicalName;
  const canSelect = !list.viewName || entity.views?.[list.viewName]?.selection !== false;
  const toRow = useRowBuilder(list);

  const sortBy = (key: string) => {
    const column = columns.find((c) => c.key === key);
    if (column) list.toggleSort(column.field.logicalName);
  };
  return (
    <kit.Table
      label={model.title(entity, true)}
      columns={columns.map(({ key, label, field, icon }) => ({
        key,
        label,
        isNumeric: field.kind === 'integer' || field.kind === 'decimal',
        icon,
        sort:
          sort?.logicalName === field.logicalName
            ? sort.descending
              ? 'descending'
              : 'ascending'
            : null,
        filterHint: filters[key] ? texts.filtered : null,
      }))}
      rows={list.records.map(toRow)}
      onSort={preset.headerClickSorts ? sortBy : null}
      columnPanel={{
        openKey,
        onOpenChange: setOpenKey,
        buttonLabel: words.filterColumn,
        title: words.filter,
        closeLabel: texts.close,
        content: openColumn && (
          <ColumnPanel
            key={openColumn.key}
            column={openColumn}
            list={list}
            onClose={() => setOpenKey(null)}
          />
        ),
      }}
      selection={
        canSelect
          ? {
              selectedIds: list.selectedIds,
              onGesture: list.select,
              texts: { selectAll: texts.selectAll, selectRow: texts.selectRecord },
            }
          : null
      }
      openOn={preset.openRowOn}
      onOpen={(id) => navigation.navigate(navigation.recordUrl(name, id))}
      onNavigate={navigation.navigate}
      isLoading={list.isLoading}
      loadingLabel={texts.loading}
      emptyText={list.error ? texts.notLoaded : texts.noRecords}
      fillsHeight={fillsHeight}
      pager={<ListPager list={list} />}
    />
  );
}

/** The primary cell opens the record, a lookup cell the record it points at. */
function useRowBuilder({ entity, columns }: RecordListState): (record: IRecord) => TableRow {
  const { model, texts, preset, navigation, extensions } = useEav();
  const drawCell = (column: ListColumnModel, record: IRecord, text: string) => {
    const Cell = column.field.control && extensions.cells?.[column.field.control];
    if (!Cell) return undefined;
    const value = record[column.field.logicalName];
    return (
      <Registered>
        <Cell value={value} text={text} record={record} column={column} />
      </Registered>
    );
  };
  const toText = (column: ListColumnModel, record: IRecord) =>
    formatValue(model, column.field, record, texts, preset.cellFormat);

  return (record) => {
    const href = navigation.recordUrl(entity.logicalName, record.id);
    const named = columns.find((column) => column.isPrimary) ?? columns[0];
    return {
      id: record.id,
      label: (named && toText(named, record)) || texts.unnamed,
      href,
      cells: columns.map((column) => {
        const { key, field, isPrimary } = column;
        const text = toText(column, record);
        const node = drawCell(column, record, text);
        if (isPrimary) return { key, content: text || texts.unnamed, href, node };
        const targetId = record[field.logicalName];
        const isLink = field.lookupEntity && targetId && text;
        return {
          key,
          content: text,
          node,
          href: isLink ? navigation.recordUrl(field.lookupEntity ?? '', String(targetId)) : null,
        };
      }),
    };
  };
}

function ListPager({ list }: { list: RecordListState }) {
  const { kit, texts } = useEav();
  const { page, pageSize, total, records, setPage } = list;
  if (total === undefined) return null;
  const words = texts.commands;
  const first = page * pageSize;
  const summary = words.pageSummary(
    records.length === 0 ? 0 : first + 1,
    records.length === 0 ? 0 : Math.min(first + records.length, total),
    total,
    list.selectedIds.length,
  );
  return (
    <kit.Pager
      summary={summary}
      current={words.page(page + 1)}
      onFirst={page > 0 ? () => setPage(0) : null}
      onPrevious={page > 0 ? () => setPage(page - 1) : null}
      onNext={first + pageSize < total ? () => setPage(page + 1) : null}
      texts={{ first: words.firstPage, previous: words.previousPage, next: words.nextPage }}
    />
  );
}
