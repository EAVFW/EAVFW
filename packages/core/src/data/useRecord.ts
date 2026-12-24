import { useMemo } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { buildExpand } from '../model/expand';
import { toQueryString } from '../model/listModel';
import { useFetchAgain } from './useFetchAgain';
import { useReadableError } from './useReadableError';
import type { Values } from './values';

/** One record with the names of what its lookups point at. */
export function useRecord(entity: EntityDefinition, recordId: string | undefined) {
  const { model } = useEav();
  const [baseUrl, fetcher] = useJsonFetcher();
  const query = useMemo(() => {
    const fields = Object.entries(model.attributes(entity)).map(([key, attribute]) =>
      model.field(key, attribute),
    );
    const expand = buildExpand(model, fields, true);
    return expand && `?${toQueryString({ $expand: expand })}`;
  }, [model, entity]);

  const list = `${baseUrl}/entities/${entity.collectionSchemaName}`;
  const getKey = (id: string) => `${list}/records/${encodeURIComponent(id)}${query}`;
  const { mutate } = useSWRConfig();
  const fetchAgain = useFetchAgain();
  const {
    data,
    error,
    mutate: fetchRecord,
  } = useSWR<{ value: IRecord }>(recordId ? getKey(recordId) : null, {
    fetcher,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });
  const readableError = useReadableError(error);
  return {
    record: recordId ? data?.value : undefined,
    error: readableError,
    /** Shows a record as it was saved, and fetches it again for what the server adds. */
    showSaved: (id: string, values: Values) => mutate(getKey(id), { value: { ...values, id } }),
    /** Fetches the record again. */
    reload: async () => void (await fetchRecord()),
    /** Fetches the lists of the entity again, and those of the collections named. */
    reloadLists: async (collections: string[]) => {
      const names = new Set([entity.collectionSchemaName, ...collections]);
      await Promise.all([...names].map((name) => fetchAgain(`${baseUrl}/entities/${name}?`)));
    },
    baseUrl,
  };
}
