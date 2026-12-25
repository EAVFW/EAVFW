import { useState } from 'react';
import type { ReactNode } from 'react';

import type { RecordListState } from '../data/useRecordList';
import type { Values } from '../data/values';
import { useAddedRecords } from '../hooks/useAddedRecords';
import { getQuickCreateForm } from '../model/quickCreate';
import { AddedRecords } from './AddedRecords';
import { RecordDialog } from './RecordDialog';

export interface QuickCreate {
  /** Null when new records are made on a page of their own. */
  formName: string | null;
  open: () => void;
  /** Those that are filled in and not saved yet. */
  records: ReactNode;
  dialog: ReactNode;
}

/**
 * A small form beside the page, for new records that are saved together with the one on it.
 *
 * @param lookupName - Logical name of their lookup at the record on the page.
 */
export function useQuickCreate(
  list: RecordListState,
  ribbon: unknown,
  lookupName: string,
): QuickCreate {
  const { entity } = list;
  const added = useAddedRecords(entity.logicalName);
  /** A new record, or the index of one that is filled in already. */
  const [opened, setOpened] = useState<'new' | number | null>(null);
  const formName = added.canAdd ? getQuickCreateForm(entity, ribbon) : null;
  const hasRecords = added.records.length > 0;

  const close = () => setOpened(null);
  const keep = (record: Values) => {
    if (opened === 'new') added.add(record);
    else if (opened !== null) added.replace(opened, record);
    close();
  };
  return {
    formName,
    open: () => setOpened('new'),
    records: hasRecords && <AddedRecords list={list} added={added} onOpen={setOpened} />,
    dialog: formName && opened !== null && (
      <RecordDialog
        entityName={entity.logicalName}
        formName={formName}
        defaults={opened === 'new' ? undefined : added.records[opened]}
        knownLookup={lookupName}
        onDone={keep}
        onClose={close}
        placement="end"
      />
    ),
  };
}
