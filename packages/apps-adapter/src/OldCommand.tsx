import type { ComponentType, PropsWithChildren, ReactElement, ReactNode } from 'react';
import { isValidElement } from 'react';
import { RibbonButtons, WorkFlowDialog } from '@eavfw/apps';
import type { WorkFlowDialogProps } from '@eavfw/apps';
import { WorkflowCommand } from '@eavfw/core';
import type { RegisteredCommandProps } from '@eavfw/core';

import { useOldIcon } from './adaptIcon';
import { OldContexts } from './OldContexts';

/** A command registered with `RegistereRibbonButton`, in core's command bar. */
export const OldCommand = (props: RegisteredCommandProps) => (
  <OldContexts>
    <RibbonButton {...props} />
  </OldContexts>
);

/** Calls the function in the middle of a render, because it may use hooks. */
function RibbonButton({ name, settings }: RegisteredCommandProps) {
  const drawn = RibbonButtons[name]({ ...settings, key: name });
  if (isWorkflow(drawn)) return <OldWorkflow {...drawn.props} />;
  if (!Array.isArray(drawn)) return <>{drawn}</>;
  const [first, ...contexts] = drawn as [
    ReactNode | ComponentType<object>,
    ...ComponentType<PropsWithChildren>[],
  ];
  const First = typeof first === 'function' ? first : null;
  const element = First ? <First {...settings} /> : (first as ReactNode);
  return contexts.reduceRight(
    (children, Context, index) => <Context key={index}>{children}</Context>,
    <>{element}</>,
  );
}

const isWorkflow = (drawn: unknown): drawn is ReactElement<WorkFlowDialogProps> =>
  isValidElement(drawn) && drawn.type === WorkFlowDialog;

/** Registered with `RegisterWorkflowRibbonButton`. Core asks, starts it and shows what changed. */
function OldWorkflow(props: WorkFlowDialogProps) {
  const { ribbonkey, text = ribbonkey, title, iconProps, workflow, disabledHook } = props;
  const useIsDisabled = disabledHook ?? (() => false);
  const isDisabled = useIsDisabled();
  const icon = useOldIcon(iconProps?.iconName);
  if (!workflow) throw new Error(`Give the command "${ribbonkey}" a workflow to start`);
  return (
    <WorkflowCommand
      name={ribbonkey}
      label={text}
      title={title}
      icon={icon}
      workflow={workflow}
      isDisabled={isDisabled}
    />
  );
}
