import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { buildListColumns, buildListQuery } from '../model/listModel';
import { useDebounced } from './useDebounced';

export interface RecordListOptions {
  entityName: string;
  viewName?: string;
  filter?: string;
  pageSize?: number;
  /** Attribute to leave out, e.g. the parent in a related list. */
  hideColumn?: string;
}

const SWR_OPTIONS = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  keepPreviousData: true,
};

/** Fetch, sort, search and page the records of an entity. */
export function useRecordList(options: RecordListOptions) {
  const { entityName, viewName, filter, pageSize = 25, hideColumn } = options;
  const { model } = useEav();
  const entity = model.get(entityName);
  const columns = useMemo(
    () =>
      buildListColumns(model, entity, viewName).filter((c) => c.field.logicalName !== hideColumn),
    [model, entity, viewName, hideColumn],
  );

  const [page, setPage] = useState(0);
  const [search, setSearchText] = useState('');
  const [sort, setSort] = useState<{ logicalName: string; descending: boolean }>();
  const debouncedSearch = useDebounced(search, 250);

  const [baseUrl, fetcher] = useJsonFetcher();
  const query = buildListQuery(model, entity, columns, {
    viewName,
    filter,
    search: debouncedSearch,
    sort,
    page,
    pageSize,
  });
  const url = `${baseUrl}/entities/${entity.collectionSchemaName}`;
  const rows = useSWR<{ items: IRecord[] }>(`${url}?${query.rows}`, { ...SWR_OPTIONS, fetcher });
  const count = useSWR<{ count?: number }>(`${url}?${query.count}`, { ...SWR_OPTIONS, fetcher });

  return {
    entity,
    columns,
    records: rows.data?.items ?? [],
    total: count.data?.count,
    error: rows.error as Error | undefined,
    isLoading: rows.isLoading,
    page,
    pageSize,
    setPage,
    search,
    setSearch: (text: string) => {
      setSearchText(text);
      setPage(0);
    },
    sort,
    toggleSort: (logicalName: string) => {
      setSort((old) => ({
        logicalName,
        descending: old?.logicalName === logicalName && !old.descending,
      }));
      setPage(0);
    },
  };
}
