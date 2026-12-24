import { useMemo } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getNavigationName } from '../model/EntityModel';
import { toQueryString } from '../model/listModel';
import type { Values } from './values';

/** One record with the names of what its lookups point at. */
export function useRecord(entity: EntityDefinition, recordId: string | undefined) {
  const { model } = useEav();
  const [baseUrl, fetcher] = useJsonFetcher();
  const query = useMemo(() => {
    const lookups = Object.entries(model.attributes(entity))
      .map(([key, attribute]) => model.field(key, attribute))
      .filter((field) => field.lookupEntity);
    const expand = lookups.map((field) => getNavigationName(field.logicalName)).join(',');
    return expand && `?${toQueryString({ $expand: expand })}`;
  }, [model, entity]);

  const list = `${baseUrl}/entities/${entity.collectionSchemaName}`;
  const getKey = (id: string) => `${list}/records/${encodeURIComponent(id)}${query}`;
  const { mutate } = useSWRConfig();
  const {
    data,
    error,
    mutate: fetchAgain,
  } = useSWR<{ value: IRecord }>(recordId ? getKey(recordId) : null, {
    fetcher,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });
  return {
    record: recordId ? data?.value : undefined,
    error: error as Error | undefined,
    /** Shows a record as it was saved, and fetches it again for what the server adds. */
    showSaved: (id: string, values: Values) => mutate(getKey(id), { value: { ...values, id } }),
    /** Fetches the record again. */
    reload: async () => void (await fetchAgain()),
    /** Fetches the lists of the entity again. */
    reloadLists: () => mutate((key) => typeof key === 'string' && key.startsWith(`${list}?`)),
    baseUrl,
  };
}
