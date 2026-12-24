import { useJsonFetcher } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { buildListQuery, isListHidden, pickView } from '../model/listModel';
import { useCount } from './useCount';
import { useReadableError } from './useReadableError';

export interface RecordCountOptions {
  entityName: string;
  /** Counts what the view shows. Leave out for the first view. */
  viewName?: string;
  /** OData, on top of the filter of the view. */
  filter?: string;
  /** Fetches nothing. */
  isPaused?: boolean;
}

export interface RecordCount {
  /** Undefined until it is known, and when the user may see none of the views. */
  count: number | undefined;
  error: Error | undefined;
}

/**
 * How many records there are, without fetching them. A list has the number of its own records in
 * `total`.
 *
 * @example
 * ```tsx
 * const { count } = useRecordCount({ entityName: 'task', filter: 'status eq 0' });
 * ```
 */
export function useRecordCount(options: RecordCountOptions): RecordCount {
  const { entityName, filter, isPaused = false } = options;
  const { model, user, extensions } = useEav();
  const [baseUrl] = useJsonFetcher();
  const entity = model.get(entityName);
  const viewName = pickView(entity, user, options.viewName);
  const query = buildListQuery(model, entity, [], {
    viewName,
    filter,
    page: 0,
    pageSize: null,
    refineQuery: (asked) => extensions.refineListQuery?.(asked, { entityName, viewName }) ?? asked,
  }).count;
  const isFetched = !isPaused && !isListHidden(entity, user);
  const { count, error } = useCount(
    isFetched ? `${baseUrl}/entities/${entity.collectionSchemaName}?${query}` : null,
  );
  return { count, error: useReadableError(error) };
}
