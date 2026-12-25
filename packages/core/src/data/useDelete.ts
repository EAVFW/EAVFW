import { useRef, useState } from 'react';
import { useClientContext, useJsonFetcher } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { deleteRecords } from './deleteRecords';
import type { RecordFailure } from './deleteRecords';
import { useFetchAgain } from './useFetchAgain';

export interface DeleteState {
  /** The user has to answer whether the records are to be deleted. */
  isAsking: boolean;
  ask: () => void;
  cancel: () => void;
  /**
   * Deletes them, and fetches the lists of the entity again. Gives true when all are gone. While it
   * is running it gives the answer of that one.
   */
  confirm: () => Promise<boolean>;
  isDeleting: boolean;
  /** Those that are still there, and why. */
  failures: RecordFailure[];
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
  const [failures, setFailures] = useState<RecordFailure[]>([]);
  const list = `${baseUrl}/entities/${model.get(entityName).collectionSchemaName}?`;

  const running = useRef<Promise<boolean> | null>(null);
  const run = async () => {
    setIsAsking(false);
    setIsDeleting(true);
    setFailures([]);
    try {
      const failed = await deleteRecords({ model, entityName, ids, baseUrl, onRequestInit });
      setFailures(failed);
      await fetchAgain(list);
      return failed.length === 0;
    } finally {
      running.current = null;
      setIsDeleting(false);
    }
  };
  return {
    isAsking,
    ask: () => setIsAsking(true),
    cancel: () => setIsAsking(false),
    confirm: () => {
      running.current ??= run();
      return running.current;
    },
    isDeleting,
    failures,
    dismiss: () => setFailures([]),
  };
}
