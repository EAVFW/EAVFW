import { Fragment } from 'react';
import type { ComponentType, PropsWithChildren, ReactNode } from 'react';
import { RibbonButtons, RibbonContext } from '@eavfw/apps';
import { useCommand } from '@eavfw/core';
import type { RegisteredCommandProps } from '@eavfw/core';
import type { ICommandBarItemProps } from '@fluentui/react';

import { OldAppContexts } from './OldAppContexts';
import { useOldRibbon } from './useOldRibbon';

/** A command registered with `RegistereRibbonButton`, in core's command bar. */
export function OldCommand({ name, settings }: RegisteredCommandProps) {
  const ribbon = useOldRibbon();
  return (
    <OldAppContexts>
      <RibbonContext.Provider value={ribbon}>
        <RibbonButton name={name} settings={settings} />
      </RibbonContext.Provider>
      {ribbon.buttons.map((button) => (
        <Button key={button.key} button={button} />
      ))}
    </OldAppContexts>
  );
}

/** Calls the function in the middle of a render, because it may use hooks. */
function RibbonButton({ name, settings }: RegisteredCommandProps) {
  const drawn = RibbonButtons[name]({ ...settings, key: name });
  if (!Array.isArray(drawn)) return <>{drawn}</>;
  const [first, ...contexts] = drawn as [
    ReactNode | ComponentType<object>,
    ...ComponentType<PropsWithChildren>[],
  ];
  const First = typeof first === 'function' ? first : null;
  const element = First ? <First {...settings} /> : (first as ReactNode);
  return contexts.reduceRight<ReactNode>(
    (children, Context, index) => <Context key={index}>{children}</Context>,
    <Fragment>{element}</Fragment>,
  );
}

function Button({ button }: { button: ICommandBarItemProps }) {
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
