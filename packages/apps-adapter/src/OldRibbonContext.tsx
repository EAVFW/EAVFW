import type { PropsWithChildren } from 'react';
import { RibbonContext } from '@eavfw/apps';
import { ManifestCommand, useCommand } from '@eavfw/core';

import { useOldIcon } from './adaptIcon';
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
          <ActionsButton key={button.key} button={button} />
        ) : (
          <Button key={button.key} button={button} />
        ),
      )}
    </>
  );
}

/** Does what the button says it does, as a command that is written in the manifest. */
function ActionsButton({ button }: { button: OldButton }) {
  const icon = useOldIcon(button.iconProps?.iconName);
  return <ManifestCommand name={button.key} settings={{ ...button }} icon={icon} />;
}

function Button({ button }: { button: OldButton }) {
  const { key, text = '', title, iconProps, disabled = false, onClick } = button;
  useCommand({
    key,
    label: text,
    title,
    icon: useOldIcon(iconProps?.iconName),
    isDisabled: disabled,
    onRun: () => void onClick?.(),
  });
  return null;
}
