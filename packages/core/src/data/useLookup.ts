import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import type { LookupOption } from '../kit';
import { buildSearchFilter, toQueryString } from '../model/listModel';
import { useDebounced } from './useDebounced';

const PAGE = 20;

/** Search the records a lookup can point at, and name the selected one. */
export function useLookup(
  entityName: string,
  selectedId?: string,
  selectedRecord?: IRecord | null,
) {
  const { model } = useEav();
  const entity = model.get(entityName);
  const primary = model.primaryField(entity);
  const [baseUrl, fetcher] = useJsonFetcher();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState<string | null>(null);
  const text = useDebounced(search ?? '', 250).trim();
  const url = `${baseUrl}/entities/${entity.collectionSchemaName}`;

  const query = toQueryString({
    $select: `id,${primary}`,
    $filter: text ? buildSearchFilter(primary, text) : undefined,
    $orderby: primary,
    $top: PAGE,
  });
  const { data, isLoading, error } = useSWR<{ items: IRecord[] }>(
    isOpen ? `${url}?${query}` : null,
    { fetcher, revalidateOnFocus: false, keepPreviousData: true },
  );
  const options = useMemo<LookupOption[]>(
    () => (data?.items ?? []).map((r) => ({ id: r.id, label: String(r[primary] ?? r.id) })),
    [data, primary],
  );

  const known =
    (selectedRecord?.id === selectedId && (selectedRecord?.[primary] as string | undefined)) ||
    options.find((o) => o.id === selectedId)?.label;
  const [names, setNames] = useState<Record<string, string>>({});
  const remembered = selectedId ? names[selectedId] : undefined;
  const single = useSWR<{ value: IRecord }>(
    selectedId && !known && !remembered
      ? `${url}/records/${encodeURIComponent(selectedId)}?${toQueryString({ $select: `id,${primary}` })}`
      : null,
    { fetcher, revalidateOnFocus: false },
  );

  return {
    options,
    isLoading,
    error: error as Error | undefined,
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
