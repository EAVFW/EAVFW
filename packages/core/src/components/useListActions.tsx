import { useEffect } from 'react';
import type { ReactNode } from 'react';

import { useDelete } from '../data/useDelete';
import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { ConfirmDialog } from './ConfirmDialog';
import type { StandardCommand } from '../model/commands';

export interface ListActions {
  create: StandardCommand;
  remove: StandardCommand;
  messages: ReactNode;
  dialog: ReactNode;
  isBusy: boolean;
}

/** New and Delete for a list, with the question, the errors and the reload that belong to them. */
export function useListActions(
  list: RecordListState,
  createLabel: string,
  startValues: Record<string, string>,
  /** Instead of the page of a new record. */
  onCreate?: () => void,
): ListActions {
  const { kit, texts, navigation, session } = useEav();
  const name = list.entity.logicalName;
  const { selectedIds } = list;
  const deletion = useDelete(name, selectedIds);
  const { isDeleting, failures } = deletion;
  useEffect(() => (isDeleting ? session.startTask() : undefined), [isDeleting, session]);

  const count = selectedIds.length;
  return {
    create: {
      key: 'new',
      label: createLabel,
      icon: 'add',
      isDisabled: list.isHidden,
      isBusy: false,
      onRun: onCreate ?? (() => navigation.navigate(navigation.createUrl(name, startValues))),
      more: null,
    },
    remove: {
      key: 'delete',
      label: texts.commands.delete,
      icon: 'delete',
      isDisabled: count === 0 || isDeleting,
      isBusy: isDeleting,
      onRun: deletion.ask,
      more: null,
    },
    messages: (
      <>
        {list.error && (
          <kit.Message intent="error" title={texts.notLoaded} close={null}>
            {list.error.message}
          </kit.Message>
        )}
        {failures.length > 0 && (
          <kit.Message
            intent="error"
            title={texts.notDeleted(failures.length)}
            close={{ label: texts.close, onClose: deletion.dismiss }}
          >
            {[...new Set(failures.map((failure) => failure.message))].join(', ')}
          </kit.Message>
        )}
      </>
    ),
    dialog: (
      <ConfirmDialog
        isOpen={deletion.isAsking}
        title={texts.deleteTitle(count)}
        text={texts.deleteText}
        confirmLabel={texts.dialog.delete}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
      />
    ),
    isBusy: list.isBusy || isDeleting,
  };
}
