import { useState } from 'react';
import type { ReactNode } from 'react';
import type { IRecord } from '@eavfw/manifest';

import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import type { TableRow } from '../kit';
import { formatValue } from '../model/formatValue';
import { getPointedAt, isStored } from '../model/polyLookup';
import { readPath } from '../model/readPath';
import type { ListColumnModel } from '../model/types';
import { canSelect } from '../model/viewSettings';
import { ColumnPanel } from './ColumnPanel';
import { ListPager } from './ListPager';
import { Registered } from './Registered';

export interface RecordTableProps {
  list: RecordListState;
  /** See `TableProps`. */
  fillsHeight: boolean;
  /** Draws the header of a column. It is inside the header's button. */
  drawHeader?: (column: ListColumnModel) => ReactNode;
}

/** The records of a list with sorting, filters, selection and paging. */
export function RecordTable({ list, fillsHeight, drawHeader }: RecordTableProps) {
  const { kit, model, texts, preset, navigation } = useEav();
  const { entity, columns, sort, filters } = list;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openColumn = columns.find((column) => column.key === openKey);
  const words = texts.commands;
  const name = entity.logicalName;
  const isSelectable = canSelect(entity, list.viewName);
  const toRow = useRowBuilder(list);

  const sortBy = (key: string) => {
    const column = columns.find((c) => c.key === key);
    if (column && isStored(column.field)) list.toggleSort(column.field.logicalName);
  };
  return (
    <kit.Table
      label={model.title(entity, true)}
      columns={columns.map((column) => ({
        key: column.key,
        label: column.label,
        node: drawHeader?.(column),
        isNumeric: column.field.kind === 'integer' || column.field.kind === 'decimal',
        icon: column.icon,
        sort:
          sort?.logicalName === column.field.logicalName
            ? sort.descending
              ? 'descending'
              : 'ascending'
            : null,
        filterHint: filters[column.key] ? texts.filtered : null,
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
        isSelectable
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
      pager={<ListPager list={list} canSelect={isSelectable} />}
    />
  );
}

/** The primary cell opens the record, a lookup cell the record it points at. */
function useRowBuilder({ entity, columns }: RecordListState): (record: IRecord) => TableRow {
  const { model, texts, preset, navigation, extensions } = useEav();
  const drawCell = (column: ListColumnModel, record: IRecord, text: string) => {
    const Cell = column.field.control && extensions.cells?.[column.field.control];
    if (!Cell) return undefined;
    const value = readPath(record, column.field.logicalName);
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
        const target = text ? getPointedAt(field, record) : null;
        return {
          key,
          content: text,
          node,
          href: target && navigation.recordUrl(target.entityName, target.id),
        };
      }),
    };
  };
}
