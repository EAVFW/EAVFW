import { useCommand, useEav, useRecordForm, useWorkflowCommand } from '@eavfw/core';
import type { Values, WorkflowCommandState } from '@eavfw/core';

import { Question } from '../../../examples/own-ui/Question';
import { TaskField } from '../../../examples/own-ui/TaskField';

/** Registered as `sendOffer`, and placed by the manifest: `"ribbon": { "sendOffer": {} }`. */
export function SendOfferCommand() {
  const send = useWorkflowCommand({ workflow: 'SendOffer', title: 'Send offer' });
  useCommand({
    key: 'sendOffer',
    label: 'Send offer',
    isBusy: send.isBusy,
    isDisabled: send.isDisabled,
    onRun: send.open,
  });
  return send.input && <SendOfferQuestion input={send.input} send={send} />;
}

interface SendOfferQuestionProps {
  input: NonNullable<WorkflowCommandState['input']>;
  send: WorkflowCommandState;
}

/** What the workflow asks for, as a form. It is checked, and handed over instead of saved. */
function SendOfferQuestion({ input, send }: SendOfferQuestionProps) {
  const { texts } = useEav();
  const { form, defaults, toPayload } = input;
  const state = useRecordForm({ entityName: null, form, defaults, isDraft: true });
  const start = () => {
    if (state.check()) return;
    const payload: Values = toPayload(state.getNewRecord());
    void send.start(payload);
  };
  return (
    <Question title="Send offer" text="What should the offer say?" onCancel={send.close}>
      {state.tabs
        .flatMap(({ columns }) => columns)
        .flatMap(({ sections }) => sections)
        .flatMap(({ fields }) => fields)
        .map((field) => (
          <TaskField key={field.key} field={field} form={state} />
        ))}
      {send.error && <p role="alert">{send.error}</p>}
      <button disabled={send.isBusy} onClick={start}>
        Send
      </button>
      <button onClick={send.close}>{texts.cancel}</button>
    </Question>
  );
}
