import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { toQueryString } from '../model/listModel';
import type { FieldModel } from '../model/types';

/**
 * Help for a field: from a record of the entity the app keeps descriptions in, if there is one for
 * the field in the language of the app, and otherwise from the manifest.
 */
export function useDescription(entity: EntityDefinition, field: FieldModel): string | null {
  const { model, descriptionEntity } = useEav();
  const [baseUrl, fetcher] = useJsonFetcher();
  const collection = descriptionEntity && model.get(descriptionEntity).collectionSchemaName;
  const query = toQueryString({ $filter: `entity eq '${entity.logicalName}'` });
  const { data } = useSWR<{ items: IRecord[] }>(
    collection ? `${baseUrl}/entities/${collection}?${query}` : null,
    { fetcher, revalidateOnFocus: false },
  );
  const found = data?.items.find(
    ({ name, locale }) => name === field.logicalName && String(locale) === model.locale,
  );
  const schema = field.settings.schema as { description?: string } | undefined;
  const words = schema?.description ?? (found?.description as string | undefined);
  return words ?? field.description ?? null;
}
