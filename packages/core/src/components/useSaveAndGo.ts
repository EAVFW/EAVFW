import { useEffect, useState } from 'react';

import type { RecordFormState } from '../data/useRecordForm';
import type { SaveResult } from '../data/saveRecord';
import { useEav } from '../EavProvider';

/** Where to go when a save went well: `record` is the page of a new record. Null to stay. */
export type Goal = 'back' | 'record' | 'new' | null;

export interface SaveAndGoOptions {
  /** Before the address changes to the one of the new record. */
  onCreated?: (id: string) => void;
  /** Shows an empty form. */
  onStartOver?: () => void;
}

/**
 * Saves, and then goes on, unless the save failed or more was typed while it was running.
 *
 * @example
 * ```tsx
 * const form = useRecordForm({ entityName: 'task', recordId });
 * const saveAndGo = useSaveAndGo(form);
 * <button onClick={() => void saveAndGo('back')}>Save and close</button>
 * ```
 */
export function useSaveAndGo(
  state: RecordFormState,
  { onCreated, onStartOver }: SaveAndGoOptions = {},
): (goal: Goal) => Promise<SaveResult> {
  const { navigation } = useEav();
  const { createdId, entity, isDirty, isSaving, outcome } = state;
  const [goal, setGoal] = useState<Goal>(null);
  useEffect(() => {
    if (!goal || isSaving || !outcome) return;
    setGoal(null);
    if (outcome === 'failed' || isDirty) return;
    const go = () => {
      if (goal === 'back') {
        navigation.back();
      } else if (goal === 'new') {
        onStartOver?.();
      } else if (createdId) {
        onCreated?.(createdId);
        navigation.navigate(navigation.recordUrl(entity.logicalName, createdId), { replace: true });
      }
    };
    // After the other effects of the page: they tell the frame that nothing is unsaved any more.
    queueMicrotask(go);
  }, [goal, outcome, isSaving, isDirty, createdId, entity, navigation, onCreated, onStartOver]);
  return (next) => {
    setGoal(next);
    return state.save();
  };
}
