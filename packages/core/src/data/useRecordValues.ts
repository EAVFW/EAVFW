import { useMemo, useState } from 'react';
import type { EntityDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getStartValues, readAddressValues } from '../model/startValues';
import { useEdits } from './useEdits';
import { useRecord } from './useRecord';
import type { Values } from './values';

export interface RecordValuesOptions {
  entity: EntityDefinition;
  recordId?: string;
  defaults?: Values;
  isDraft: boolean;
}

/** A record as it is on the server or as a new one starts, and what the user has changed. */
export function useRecordValues({ entity, recordId, defaults, isDraft }: RecordValuesOptions) {
  const { model, navigation } = useEav();
  /** Set when a new record is saved, so saving once more does not make another one. */
  const [createdId, setCreatedId] = useState<string | null>(null);
  const savedId = recordId ?? createdId ?? undefined;
  const loaded = useRecord(entity, savedId);
  const { record } = loaded;
  const address = JSON.stringify(
    recordId || isDraft ? {} : readAddressValues(model, entity, navigation.getParam),
  );
  const initial = useMemo<Values>(() => {
    if (savedId) return record ?? {};
    return { ...getStartValues(model, entity, JSON.parse(address)), ...defaults };
  }, [model, entity, savedId, record, address, defaults]);

  const { edits, change, getNewest } = useEdits();
  const values = useMemo<Values>(
    () => ({ ...initial, ...edits.changes }),
    [initial, edits.changes],
  );
  return {
    ...loaded,
    savedId,
    createdId,
    setCreatedId,
    initial,
    /** As drawn. */
    values,
    edits,
    change,
    getNewest,
    /** With changes made since the page was drawn. */
    getNewestValues: (): Values => ({ ...initial, ...getNewest().changes }),
  };
}
