import { useId } from 'react';

import { ActionDialog } from '../components/ActionDialog';
import { FormColumns } from '../components/FormContent';
import { useRecordForm } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { useAppInfo } from '../hooks/useAppInfo';
import { useCommand } from '../hooks/useCommand';
import type { WorkflowInput } from '../model/workflowInput';
import { useWorkflowCommand } from './useWorkflowCommand';
import type { WorkflowCommandState } from './useWorkflowCommand';

export interface WorkflowCommandProps {
  /** Unique in the command bar. */
  name: string;
  label: string;
  /** Of the dialog and of messages. Leave out for the label. */
  title?: string;
  icon?: string;
  /** Name or id. */
  workflow: string;
  isDisabled?: boolean;
}

/**
 * A button in the command bar that starts a workflow, with a dialog for what it must know. For
 * `extensions.commands` when the manifest does not name the workflow itself.
 *
 * @example
 * ```tsx
 * const SendInvoice = () => (
 *   <WorkflowCommand name="send" label="Send invoice" workflow="SendInvoice" />
 * );
 * ```
 */
export function WorkflowCommand(props: WorkflowCommandProps) {
  const { name, label, title = label, icon = 'run', workflow, isDisabled } = props;
  const command = useWorkflowCommand({ workflow, title });
  const { input, isBusy } = command;
  useCommand({
    key: name,
    label,
    icon,
    isBusy,
    isDisabled: isDisabled || command.isDisabled,
    onRun: () => void command.open(),
  });
  return input && <InputDialog title={title} command={command} input={input} />;
}

interface InputDialogProps {
  title: string;
  command: WorkflowCommandState;
  input: WorkflowInput;
}

function InputDialog({ title, command, input }: InputDialogProps) {
  const { kit, model, texts } = useEav();
  const { error, start, close } = command;
  const entityName = useAppInfo().entityName ?? model.entities[0].logicalName;
  const { form, defaults, toPayload } = input;
  const state = useRecordForm({ entityName, form, defaults, isDraft: true });
  const idBase = useId();
  const check = () => (state.check() ? undefined : start(toPayload(state.getNewRecord())));
  return (
    <ActionDialog
      title={title}
      action={{ label: texts.workflow.start, onRun: check }}
      onClose={close}
      canCloseWhileBusy
    >
      {error !== null && (
        <kit.Message intent="error" title={texts.workflow.failed(title)} close={null}>
          {error}
        </kit.Message>
      )}
      {state.tabs.map((tab) => (
        <FormColumns
          key={tab.key}
          tab={tab}
          state={state}
          idBase={idBase}
          recordId={null}
          place="section"
        />
      ))}
    </ActionDialog>
  );
}
