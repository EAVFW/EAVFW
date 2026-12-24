import { useMemo, useRef, useState } from 'react';
import { useClientContext, useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import type { RecordFailure } from './deleteRecords';
import { saveRecord } from './saveRecord';
import type { SaveResult } from './saveRecord';
import type { SaveErrors } from './serverErrors';
import { useFetchAgain } from './useFetchAgain';
import type { RecordListState } from './useRecordList';
import type { Values } from './values';

export interface RecordChanges {
  /** The records of the list, with the changes that are on their way. */
  records: IRecord[];
  /** Shows the values at once, and saves them. They are taken back when the server says no. The name
   * of what a lookup points at is new when the save is over. */
  change: (id: string, values: Values) => Promise<SaveResult>;
  /** Ids of the records that are being saved. */
  savingIds: string[];
  /** The last one of each record that was not changed, and why. */
  failures: RecordFailure[];
  /** Forgets the failures. */
  dismiss: () => void;
}

interface Change {
  id: string;
  values: Values;
}

/**
 * Changes a value of a record where it is listed, e.g. by moving a card on a board. The rules and
 * checks of a form are not used; the server has the last word.
 *
 * @example
 * ```tsx
 * const list = useRecordList({ entityName: 'task' });
 * const { records, change } = useRecordChanges(list);
 * <button onClick={() => void change(task.id, { status: 1 })}>Close</button>
 * ```
 */
export function useRecordChanges(list: Pick<RecordListState, 'entity' | 'records'>): RecordChanges {
  const { model } = useEav();
  const { onRequestInit } = useClientContext();
  const [baseUrl] = useJsonFetcher();
  const fetchAgain = useFetchAgain();
  const [changes, setChanges] = useState<Change[]>([]);
  const [failures, setFailures] = useState<RecordFailure[]>([]);
  /** The save of each record that was asked for last. The next one waits, so they keep their order. */
  const latest = useRef(new Map<string, Promise<unknown>>());
  const { entity } = list;

  const describe = ({ general, fields }: SaveErrors): string =>
    [
      ...general,
      ...Object.entries(fields).flatMap(([name, messages]) =>
        messages.map((message) => `${model.findField(entity, name)?.label ?? name}: ${message}`),
      ),
    ].join(' ');

  const forgetFailure = (id: string) =>
    setFailures((old) => old.filter((failure) => failure.id !== id));

  const send = async (change: Change, earlier: Promise<unknown> | undefined) => {
    await earlier;
    const result = await saveRecord({
      model,
      entityName: entity.logicalName,
      recordId: change.id,
      values: change.values,
      baseUrl,
      onRequestInit,
    });
    forgetFailure(change.id);
    if (result.ok) await fetchAgain(`${baseUrl}/entities/${entity.collectionSchemaName}?`);
    else {
      const failure = { id: change.id, message: describe(result.errors) };
      setFailures((old) => [...old, failure]);
    }
    setChanges((old) => old.filter((one) => one !== change));
    return result;
  };

  const { records } = list;
  const changed = useMemo(
    () =>
      records.map((record) =>
        changes
          .filter(({ id }) => id === record.id)
          .reduce((shown, { values }) => ({ ...shown, ...values }), record),
      ),
    [records, changes],
  );
  return {
    records: changed,
    change: (id, values) => {
      const change = { id, values };
      setChanges((old) => [...old, change]);
      forgetFailure(id);
      const saved = send(change, latest.current.get(id));
      latest.current.set(id, saved);
      return saved;
    },
    savingIds: [...new Set(changes.map(({ id }) => id))],
    failures,
    dismiss: () => setFailures([]),
  };
}
