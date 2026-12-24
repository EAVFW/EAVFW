import { useEav } from '@eavfw/core';
import type { DeleteState } from '@eavfw/core';

interface DeleteQuestionProps {
  deletion: DeleteState;
  count: number;
  /** All of them are gone. */
  onDone?: () => void;
}

/** Asks before records are deleted, and says which could not be. */
export function DeleteQuestion({ deletion, count, onDone }: DeleteQuestionProps) {
  const { texts } = useEav();
  const { isAsking, failures } = deletion;
  const confirm = async () => {
    if (await deletion.confirm()) onDone?.();
  };
  return (
    <>
      {isAsking && (
        <div role="alertdialog" aria-label={texts.deleteTitle(count)}>
          {texts.deleteText}
          <button onClick={() => void confirm()}>{texts.dialog.delete}</button>
          <button onClick={deletion.cancel}>{texts.cancel}</button>
        </div>
      )}
      {failures.length > 0 && (
        <p role="alert">
          {texts.notDeleted(failures.length)}: {failures.map(({ message }) => message).join(' ')}
          <button onClick={deletion.dismiss}>{texts.close}</button>
        </p>
      )}
    </>
  );
}
