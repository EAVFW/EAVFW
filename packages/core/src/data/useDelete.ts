import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { useClientContext, useJsonFetcher } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { deleteRecords } from './deleteRecords';
import type { DeleteFailure } from './deleteRecords';

/** Ask first, then delete, then load the lists of the entity again. */
export function useDelete(entityName: string, ids: string[]) {
  const { model } = useEav();
  const { onRequestInit } = useClientContext();
  const [baseUrl] = useJsonFetcher();
  const { mutate } = useSWRConfig();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failures, setFailures] = useState<DeleteFailure[]>([]);
  const list = `${baseUrl}/entities/${model.get(entityName).collectionSchemaName}?`;

  const confirm = async (): Promise<void> => {
    setIsAsking(false);
    setIsDeleting(true);
    setFailures([]);
    const failed = await deleteRecords({ model, entityName, ids, baseUrl, onRequestInit });
    setFailures(failed);
    await mutate((key) => typeof key === 'string' && key.startsWith(list));
    setIsDeleting(false);
  };
  return {
    isAsking,
    ask: () => setIsAsking(true),
    cancel: () => setIsAsking(false),
    confirm,
    isDeleting,
    failures,
    dismiss: () => setFailures([]),
  };
}
