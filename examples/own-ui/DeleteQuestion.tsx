import { useEav } from '@eavfw/core';
import type { DeleteState } from '@eavfw/core';

import { Question } from './Question';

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
        <Question
          title={texts.deleteTitle(count)}
          text={texts.deleteText}
          onCancel={deletion.cancel}
        >
          <button type="button" onClick={() => void confirm()}>
            {texts.dialog.delete}
          </button>
          <button type="button" onClick={deletion.cancel}>
            {texts.cancel}
          </button>
        </Question>
      )}
      {failures.length > 0 && (
        <p role="alert">
          {texts.notDeleted(failures.length)}: {failures.map(({ message }) => message).join(' ')}
          <button type="button" onClick={deletion.dismiss}>
            {texts.close}
          </button>
        </p>
      )}
    </>
  );
}
