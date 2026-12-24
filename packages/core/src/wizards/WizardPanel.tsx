import { useId } from 'react';

import { FormColumns } from '../components/FormContent';
import { useEav } from '../EavProvider';
import { useConfirm } from '../hooks/useConfirm';
import { CurrentRecordContext, toCurrentRecord } from '../hooks/useCurrentRecord';
import { getControlName } from '../model/gapParts';
import { PanelSlot } from '../panels/PanelSlot';
import { useWizardSteps } from './useWizardSteps';

export interface WizardPanelProps {
  entityName: string;
  wizardName: string;
  onClose: () => void;
}

/** A wizard in a drawer: its steps, the step that is shown, and the buttons to go on. */
export function WizardPanel({ entityName, wizardName, onClose }: WizardPanelProps) {
  const { kit, model, texts } = useEav();
  const words = texts.wizard;
  const idBase = useId();
  const confirm = useConfirm();
  const wizard = useWizardSteps({ entityName, wizardName, onFinish: onClose });
  const { form, steps, step, actions } = wizard;
  const close = async () => {
    const question = {
      title: words.leaveTitle,
      text: words.leaveText,
      confirmLabel: texts.close,
    };
    if (!form.isDirty || (await confirm(question))) onClose();
  };
  if (!step) return null;
  const index = steps.indexOf(step);
  const panel = getControlName(step.settings);
  return (
    <kit.Dialog
      isOpen
      onClose={() => void close()}
      title={wizard.title}
      size="large"
      placement="end"
      isAlert={false}
      footer={
        <kit.Stack direction="row" align="end">
          {actions.map(({ key, label }) => (
            <kit.Button key={key} intent="primary" onClick={() => wizard.goOn(key)}>
              {label}
            </kit.Button>
          ))}
        </kit.Stack>
      }
      texts={{ close: texts.close }}
    >
      <kit.Steps
        label={words.steps}
        items={steps.map(({ key, title }, at) => ({
          key,
          title,
          isDone: at < index,
          isDisabled: at > index,
        }))}
        currentKey={step.key}
        onSelect={wizard.goBackTo}
        doneLabel={words.done}
      />
      <CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>
        {panel ? (
          <PanelSlot name={panel} place="step" settings={step.settings} entityName={entityName} />
        ) : (
          <FormColumns tab={step} state={form} idBase={idBase} recordId={null} place="step" />
        )}
      </CurrentRecordContext.Provider>
    </kit.Dialog>
  );
}
