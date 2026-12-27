import { useEav } from '@eavfw/core';
import type { UnsavedChanges } from '@eavfw/core';

import { Question } from './Question';

/** Asks what to do with changes that are not saved, when the user is on the way out. */
export function UnsavedQuestion({ unsaved }: { unsaved: UnsavedChanges }) {
  const { texts } = useEav();
  const { isAsking, isSaving, saveAndContinue, leave, stay } = unsaved;
  if (!isAsking) return null;
  return (
    <Question
      title={texts.leaveTitle}
      text={texts.leaveText}
      onCancel={() => {
        if (!isSaving) stay();
      }}
    >
      <button type="button" disabled={isSaving} onClick={() => void saveAndContinue()}>
        {texts.saveAndContinue}
      </button>
      <button type="button" disabled={isSaving} onClick={leave}>
        {texts.leave}
      </button>
      <button type="button" disabled={isSaving} onClick={stay}>
        {texts.stay}
      </button>
    </Question>
  );
}
