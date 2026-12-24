import { useEffect, useState } from 'react';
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

/** A small form beside the page, for new records that are saved together with the one on it. */
export function useQuickCreate(list: RecordListState, ribbon: unknown): QuickCreate {
  const { entity, reload } = list;
  const added = useAddedRecords(entity.logicalName);
  /** Which of the records is open. The number after the last one is a new one. */
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const formName = added.canAdd ? getQuickCreateForm(entity, ribbon) : null;
  const count = added.records.length;
  const hasRecords = count > 0;
  // Once they are saved they are in the list.
  useEffect(() => (hasRecords ? () => void reload() : undefined), [hasRecords, reload]);

  const close = () => setOpenIndex(null);
  const keep = (record: Values) => {
    if (openIndex === null) return;
    if (openIndex < count) added.replace(openIndex, record);
    else added.add(record);
    close();
  };
  return {
    formName,
    open: () => setOpenIndex(count),
    records: hasRecords && <AddedRecords list={list} added={added} onOpen={setOpenIndex} />,
    dialog: formName && openIndex !== null && (
      <RecordDialog
        entityName={entity.logicalName}
        formName={formName}
        defaults={added.records[openIndex]}
        onDone={keep}
        onClose={close}
        placement="end"
      />
    ),
  };
}
