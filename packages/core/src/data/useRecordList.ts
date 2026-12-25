import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import type { SelectionGesture } from '../kit';
import { buildColumnFilter } from '../model/filterModel';
import { buildListColumns, buildListQuery, isListHidden, pickView } from '../model/listModel';
import type { ListSort } from '../model/listModel';
import type { ListColumnModel } from '../model/types';
import { getPageSize, getView } from '../model/viewSettings';
import { useCount } from './useCount';
import { useDebounced } from './useDebounced';
import { useListChoices } from './useListChoices';
import type { ListStart } from './useListChoices';
import { useReadableError } from './useReadableError';

export interface RecordListOptions {
  entityName: string;
  viewName?: string;
  filter?: string;
  /** Leave out to use the view's, or the preset's when the view does not say. */
  pageSize?: number;
  /** Attribute to leave out, e.g. the parent in a related list. */
  hideColumn?: string;
  /** Fetches nothing, e.g. until the record the list belongs to is saved. */
  isPaused?: boolean;
  /** What it begins with. Changing it later changes nothing. */
  start?: ListStart;
}

const SWR_OPTIONS = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  keepPreviousData: true,
};

function getDefaultSort(columns: ListColumnModel[]): ListSort | undefined {
  const column = columns.find((c) => c.defaultSort);
  if (!column) return undefined;
  return {
    logicalName: column.field.logicalName,
    descending: column.defaultSort === 'descending',
  };
}

const NO_RECORDS: IRecord[] = [];

/**
 * Fetch, sort, filter, search, page and select the records of an entity. Another entity, view or
 * `filter` shows the first page; give the component a `key` to begin all over.
 *
 * @example
 * ```tsx
 * const list = useRecordList({ entityName: 'task', start: { search: 'paint', page: 2 } });
 * ```
 */
export function useRecordList(options: RecordListOptions) {
  const { model, preset, user, extensions } = useEav();
  const { entityName, filter, hideColumn } = options;
  const { showSystemColumns } = preset;
  const entity = model.get(entityName);
  const viewName = pickView(entity, user, options.viewName);
  const pageSize = options.pageSize ?? getPageSize(getView(entity, viewName), preset.rowsPerPage);
  const isHidden = isListHidden(entity, user);
  const isFetched = !isHidden && !options.isPaused;
  const columns = useMemo(
    () =>
      buildListColumns(model, entity, { viewName, user, showSystemColumns }).filter(
        (c) => c.field.logicalName !== hideColumn,
      ),
    [model, entity, viewName, user, showSystemColumns, hideColumn],
  );

  const choices = useListChoices(JSON.stringify([entityName, viewName, filter]), options.start);
  const { search, filters, selection } = choices;
  const debouncedSearch = useDebounced(search, 250);
  const sort = choices.sort ?? getDefaultSort(columns);

  const columnFilters = columns.flatMap(({ key, field }) => {
    const built = filters[key] && buildColumnFilter(model, field, filters[key]);
    return built?.ok && built.filter ? [built.filter] : [];
  });
  const buildQuery = (page: number) =>
    buildListQuery(model, entity, columns, {
      viewName,
      filter,
      columnFilters,
      search: debouncedSearch,
      sort,
      page,
      pageSize,
      refineQuery: (query) =>
        extensions.refineListQuery?.(query, { entityName, viewName }) ?? query,
    });
  const [baseUrl, fetcher] = useJsonFetcher();
  const url = `${baseUrl}/entities/${entity.collectionSchemaName}`;
  const count = useCount(isFetched ? `${url}?${buildQuery(0).count}` : null);
  const total = count.count;
  // Deleting the last rows can leave us on a page that no longer exists.
  const lastPage =
    total === undefined ? Infinity : Math.max(0, Math.ceil(total / (pageSize ?? Infinity)) - 1);
  const page = Math.min(choices.page, lastPage);
  const rows = useSWR<{ items: IRecord[] }>(isFetched ? `${url}?${buildQuery(page).rows}` : null, {
    ...SWR_OPTIONS,
    fetcher,
  });
  // `keepPreviousData` still holds the page before one that failed.
  const records = (!rows.error && rows.data?.items) || NO_RECORDS;

  const { mutate: fetchRows } = rows;
  const { fetchAgain: fetchCount } = count;
  const reload = useCallback(
    async () => void (await Promise.all([fetchRows(), fetchCount()])),
    [fetchRows, fetchCount],
  );

  const error = useReadableError(rows.error ?? count.error);

  return {
    entity,
    viewName,
    /** The user may see none of the entity's views. */
    isHidden,
    columns,
    records,
    total,
    error,
    isLoading: rows.isLoading,
    isBusy: rows.isValidating || count.isValidating,
    /** Fetches the rows and their number again. */
    reload,
    page,
    /** Null when the view has no pages. */
    pageSize,
    setPage: choices.goToPage,
    search,
    setSearch: choices.setSearch,
    sort,
    setSort: choices.setSort,
    toggleSort: (logicalName: string) =>
      choices.setSort({
        logicalName,
        descending: sort?.logicalName === logicalName && !sort.descending,
      }),
    /** By column key. */
    filters,
    /** Null removes the filter. Without one the list stays as it is. */
    setFilter: choices.setFilter,
    /** Only rows that are still there. */
    selectedIds: selection.ids.filter((id) => records.some((record) => record.id === id)),
    select: (gesture: SelectionGesture) =>
      choices.select(
        gesture,
        records.map((record) => record.id),
      ),
  };
}

export type RecordListState = ReturnType<typeof useRecordList>;
