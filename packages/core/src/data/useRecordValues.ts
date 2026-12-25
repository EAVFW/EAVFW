import { useMemo, useState } from 'react';
import type { EntityDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { getStartValues, readAddressValues } from '../model/startValues';
import type { Settings } from '../model/types';
import { NO_VALUES } from './objects';
import { useEdits } from './useEdits';
import { useRecord } from './useRecord';
import type { Values } from './values';

export interface RecordValuesOptions {
  entity: EntityDefinition;
  recordId?: string;
  /** The form the record is shown in: its settings for each attribute, by key. */
  entries?: Record<string, Settings>;
  defaults?: Values;
  isDraft: boolean;
}

/** A record as it is on the server or as a new one starts, and what the user has changed. */
export function useRecordValues(options: RecordValuesOptions) {
  const { entity, recordId, entries, defaults, isDraft } = options;
  const { model, navigation } = useEav();
  const scope = useExpressionScope(NO_VALUES);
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
    const start = getStartValues(model, entity, { address: JSON.parse(address), entries, scope });
    return { ...start, ...defaults };
  }, [model, entity, savedId, record, address, entries, scope, defaults]);

  const editsState = useEdits();
  const { edits, getNewest } = editsState;
  const values = useMemo<Values>(
    () => ({ ...initial, ...edits.changes }),
    [initial, edits.changes],
  );
  return {
    ...loaded,
    ...editsState,
    savedId,
    createdId,
    setCreatedId,
    initial,
    /** As drawn. */
    values,
    /** With changes made since the page was drawn. */
    getNewestValues: (): Values => ({ ...initial, ...getNewest().changes }),
  };
}
