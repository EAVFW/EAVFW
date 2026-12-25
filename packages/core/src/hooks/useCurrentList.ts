import { createContext, useContext } from 'react';
import type { IRecord } from '@eavfw/manifest';

import type { RecordListState } from '../data/useRecordList';

/** The list around a component. */
export interface CurrentList {
  entityName: string;
  viewName: string | null;
  /** On the page that is shown. */
  records: IRecord[];
  selectedIds: string[];
  selectedRecords: IRecord[];
  /** Fetches the rows again. Search, sorting, page and selection stay. */
  reload: () => Promise<void>;
}

export const CurrentListContext = createContext<CurrentList | null>(null);

/**
 * The list this component is in. Null outside a list. A list on a form is nearer than the form's
 * own page, so a command of that list sees the list, and the form through `useCurrentRecord`.
 *
 * @example
 * ```tsx
 * const list = useCurrentList();
 * useCommand({
 *   key: 'archive',
 *   label: 'Archive',
 *   isDisabled: !list?.selectedIds.length,
 *   onRun: () => archive(list?.selectedIds ?? []).then(list?.reload),
 * });
 * ```
 */
export const useCurrentList = (): CurrentList | null => useContext(CurrentListContext);

/** For a page of your own: `<CurrentListContext.Provider value={toCurrentList(list)}>`. */
export function toCurrentList(list: RecordListState): CurrentList {
  const { entity, viewName, records, selectedIds, reload } = list;
  return {
    entityName: entity.logicalName,
    viewName,
    records,
    selectedIds,
    selectedRecords: records.filter((record) => selectedIds.includes(record.id)),
    reload,
  };
}
