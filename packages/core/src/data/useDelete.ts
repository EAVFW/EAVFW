import { useState } from 'react';
import { useClientContext, useJsonFetcher } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { deleteRecords } from './deleteRecords';
import type { DeleteFailure } from './deleteRecords';
import { useFetchAgain } from './useFetchAgain';

export interface DeleteState {
  /** The user has to answer whether the records are to be deleted. */
  isAsking: boolean;
  ask: () => void;
  cancel: () => void;
  /** Deletes them, and fetches the lists of the entity again. Gives true when all are gone. */
  confirm: () => Promise<boolean>;
  isDeleting: boolean;
  /** Those that are still there, and why. */
  failures: DeleteFailure[];
  /** Forgets the failures. */
  dismiss: () => void;
}

/**
 * Deletes records after a question. `texts` of `useEav` has words for it: `deleteTitle(count)`,
 * `deleteText` and `notDeleted(count)`.
 *
 * @example
 * ```tsx
 * const deletion = useDelete('task', list.selectedIds);
 * return deletion.isAsking ? (
 *   <button onClick={() => void deletion.confirm()}>Yes, delete</button>
 * ) : (
 *   <button onClick={deletion.ask}>Delete</button>
 * );
 * ```
 */
export function useDelete(entityName: string, ids: string[]): DeleteState {
  const { model } = useEav();
  const { onRequestInit } = useClientContext();
  const [baseUrl] = useJsonFetcher();
  const fetchAgain = useFetchAgain();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failures, setFailures] = useState<DeleteFailure[]>([]);
  const list = `${baseUrl}/entities/${model.get(entityName).collectionSchemaName}?`;

  return {
    isAsking,
    ask: () => setIsAsking(true),
    cancel: () => setIsAsking(false),
    confirm: async () => {
      setIsAsking(false);
      setIsDeleting(true);
      setFailures([]);
      const failed = await deleteRecords({ model, entityName, ids, baseUrl, onRequestInit });
      setFailures(failed);
      await fetchAgain(list);
      setIsDeleting(false);
      return failed.length === 0;
    },
    isDeleting,
    failures,
    dismiss: () => setFailures([]),
  };
}
