import { useMemo } from 'react';
import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getNavigationName } from '../model/EntityModel';
import { toQueryString } from '../model/listModel';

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
  const { data, error, mutate } = useSWR<{ value: IRecord }>(
    recordId ? `${list}/records/${encodeURIComponent(recordId)}${query}` : null,
    { fetcher, revalidateOnFocus: false, revalidateOnReconnect: false },
  );
  return {
    record: recordId ? data?.value : undefined,
    error: error as Error | undefined,
    reload: mutate,
    /** Where the entity's lists are fetched from. */
    list,
    baseUrl,
  };
}
