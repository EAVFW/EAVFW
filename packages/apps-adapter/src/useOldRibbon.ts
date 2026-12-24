import { useEffect, useMemo, useRef, useState } from 'react';
import { useCurrentRecord } from '@eavfw/core';
import type { ICommandBarItemProps } from '@fluentui/react';

import { makeRibbonEvents } from './makeRibbonEvents';
import type { OldRibbon } from './makeRibbonEvents';

/** The old hook is used inside the command's own render, so it keeps the old order of its hooks. */
function useRegisteredButton(
  { addButton, removeButton, events }: Omit<OldRibbon, 'registerButton'>,
  button: ICommandBarItemProps,
  deps: unknown[],
): void {
  const {
    key,
    visible,
    onClick = () => events.emit(key),
  } = button as ICommandBarItemProps & {
    visible?: boolean;
  };
  useEffect(() => {
    if (visible !== false) addButton({ ...button, onClick });
    return () => removeButton(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the command gives its own list
  }, deps);
}

/** What `useRibbon` gives an old command, with the buttons it has registered. */
export function useOldRibbon(): OldRibbon {
  const record = useCurrentRecord();
  const [buttons, setButtons] = useState<ICommandBarItemProps[]>([]);
  const [events] = useState(makeRibbonEvents);
  const save = useRef(record?.save);
  useEffect(() => {
    save.current = record?.save;
  });
  useEffect(() => {
    const onSave = () => void save.current?.();
    events.on('onSave', onSave);
    return () => events.off('onSave', onSave);
  }, [events]);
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
