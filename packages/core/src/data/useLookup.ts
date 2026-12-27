import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import type { LookupOption } from '../kit';
import { buildSearchFilter, joinFilters, toQueryString } from '../model/listModel';
import { useDebounced } from './useDebounced';
import { useReadableError } from './useReadableError';

const PAGE = 20;
const NO_OPTIONS: LookupOption[] = [];

interface SearchOptions {
  url: string;
  primary: string;
  isOpen: boolean;
  wanted: string;
  filter: string | undefined;
}

/** Only what was found for the text as it is now, so Enter never chooses something else. */
function useSearch({ url, primary, isOpen, wanted, filter }: SearchOptions) {
  const [, fetcher] = useJsonFetcher();
  const text = useDebounced(wanted, 250);
  const query = toQueryString({
    $select: `id,${primary}`,
    $filter: joinFilters([filter, text ? buildSearchFilter(primary, text) : undefined]),
    $orderby: primary,
    $top: PAGE,
  });
  const { data, isLoading, error } = useSWR<{ items: IRecord[] }>(
    isOpen ? `${url}?${query}` : null,
    { fetcher, revalidateOnFocus: false },
  );
  const found = useMemo<LookupOption[]>(
    () => (data?.items ?? []).map((r) => ({ id: r.id, label: String(r[primary] ?? r.id) })),
    [data, primary],
  );
  const readableError = useReadableError(error);
  const isBehind = wanted !== text;
  return {
    options: isBehind ? NO_OPTIONS : found,
    isLoading: isBehind || isLoading,
    error: readableError,
  };
}

export interface LookupOptions {
  entityName: string;
  selectedId?: string | null;
  /** The chosen record, when it is known already. */
  selectedRecord?: IRecord | null;
  /** Finds only the records that fit it. OData. `useLookupFilter` gives that of the manifest. */
  filter?: string;
}

/** Search the records a lookup can point at, and name the selected one. */
export function useLookup({ entityName, selectedId, selectedRecord, filter }: LookupOptions) {
  const { model } = useEav();
  const entity = model.get(entityName);
  const primary = model.primaryField(entity);
  const [baseUrl, fetcher] = useJsonFetcher();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState<string | null>(null);
  const url = `${baseUrl}/entities/${entity.collectionSchemaName}`;
  const found = useSearch({ url, primary, isOpen, wanted: search?.trim() ?? '', filter });

  const known =
    (selectedRecord?.id === selectedId && (selectedRecord?.[primary] as string | undefined)) ||
    found.options.find((o) => o.id === selectedId)?.label;
  const [names, setNames] = useState<Record<string, string>>({});
  const remembered = selectedId ? names[selectedId] : undefined;
  const single = useSWR<{ value: IRecord }>(
    selectedId && !known && !remembered
      ? `${url}/records/${encodeURIComponent(selectedId)}?${toQueryString({ $select: `id,${primary}` })}`
      : null,
    { fetcher, revalidateOnFocus: false },
  );

  return {
    ...found,
    /** Null until something is typed. */
    search,
    setSearch,
    isOpen,
    /** Closing forgets the search, so the next time starts with everything. */
    setIsOpen: (next: boolean) => {
      setIsOpen(next);
      if (!next) setSearch(null);
    },
    /** Remember a picked name, so it survives the next search. */
    remember: (option: LookupOption) => setNames((old) => ({ ...old, [option.id]: option.label })),
    selectedLabel: selectedId
      ? known || remembered || (single.data?.value?.[primary] as string | undefined) || ''
      : '',
  };
}
