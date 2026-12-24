import type { PropsWithChildren } from 'react';
import { RibbonContext } from '@eavfw/apps';
import { ManifestCommand, useCommand } from '@eavfw/core';

import type { OldButton } from './makeRibbonEvents';
import { useOldRibbon } from './useOldRibbon';

/** Answers `useRibbon`, and shows the buttons old code gives it in core's command bar. */
export function OldRibbonContext({ children }: PropsWithChildren) {
  const ribbon = useOldRibbon();
  return (
    <>
      <RibbonContext.Provider value={ribbon}>{children}</RibbonContext.Provider>
      {ribbon.buttons.map((button) =>
        button.workflow ? (
          <ManifestCommand key={button.key} name={button.key} settings={{ ...button }} />
        ) : (
          <Button key={button.key} button={button} />
        ),
      )}
    </>
  );
}

function Button({ button }: { button: OldButton }) {
  const { key, text = '', iconProps, disabled = false, onClick } = button;
  useCommand({
    key,
    label: text,
    icon: iconProps?.iconName ?? null,
    isDisabled: disabled,
    onRun: () => void onClick?.(),
  });
  return null;
}
