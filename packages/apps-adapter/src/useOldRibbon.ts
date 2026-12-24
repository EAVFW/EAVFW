import { useEffect, useMemo, useRef, useState } from 'react';
import { useCurrentRecord, useNavigation } from '@eavfw/core';

import { makeRibbonEvents } from './makeRibbonEvents';
import type { OldButton, OldRibbon } from './makeRibbonEvents';

/** The old hook is used inside the command's own render, so it keeps the old order of its hooks. */
function useRegisteredButton(
  { addButton, removeButton, events }: Omit<OldRibbon, 'registerButton'>,
  button: OldButton,
  deps: unknown[],
): void {
  const { key, visible, onClick = () => events.emit(key) } = button;
  useEffect(() => {
    if (visible !== false) addButton({ ...button, onClick });
    return () => removeButton(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the command gives its own list
  }, deps);
}

/** Old code saves the form by sending an event, and hears of it by another. */
function useSaveEvents(events: OldRibbon['events']): void {
  const record = useCurrentRecord();
  const { back } = useNavigation();
  const newest = useRef({ record, back });
  useEffect(() => {
    newest.current = { record, back };
  });
  useEffect(() => {
    const save = async (): Promise<boolean> => {
      const { record: saving } = newest.current;
      if (!saving) return false;
      const result = await saving.save();
      const { entityName } = saving;
      events.emit('saveComplete', result.ok ? { entityName, id: result.id } : { entityName });
      return result.ok;
    };
    const onSave = () => void save();
    const onSaveAndClose = () => void save().then((isSaved) => isSaved && newest.current.back());
    events.on('onSave', onSave);
    events.on('onSaveAndClose', onSaveAndClose);
    return () => {
      events.off('onSave', onSave);
      events.off('onSaveAndClose', onSaveAndClose);
    };
  }, [events]);
}

/** What `useRibbon` gives an old command, with the buttons it has registered. */
export function useOldRibbon(): OldRibbon {
  const record = useCurrentRecord();
  const [buttons, setButtons] = useState<OldButton[]>([]);
  const [events] = useState(makeRibbonEvents);
  useSaveEvents(events);
  const canSave = !!record?.isDirty;
  return useMemo(() => {
    const ribbon: Omit<OldRibbon, 'registerButton'> = {
      canSave,
      skipRedirect: false,
      buttons,
      defaultRibbons: {},
      events,
      saveCompleted: (saved) => events.emit('saveComplete', saved),
      updateState: () => undefined,
      addButton: (button) =>
        setButtons((old) => [...old.filter(({ key }) => key !== button.key), button]),
      removeButton: (key) => setButtons((old) => old.filter((button) => button.key !== key)),
    };
    const useButton: OldRibbon['registerButton'] = (button, deps = []) =>
      useRegisteredButton(ribbon, button, deps);
    return { ...ribbon, registerButton: useButton };
  }, [canSave, buttons, events]);
}
