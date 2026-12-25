import { FormColumns } from '../components/FormContent';
import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { useConfirm } from '../hooks/useConfirm';
import { CurrentRecordContext, toCurrentRecord } from '../hooks/useCurrentRecord';
import { getControlName } from '../model/controlName';
import type { TabModel } from '../model/types';
import { PanelSlot } from '../panels/PanelSlot';
import { useWizardSteps } from './useWizardSteps';
import { WizardMessages } from './WizardMessages';

export interface WizardPanelProps {
  entityName: string;
  wizardName: string;
  onClose: () => void;
}

/** A wizard in a drawer: its steps, the step that is shown, and the buttons to go on. */
export function WizardPanel({ entityName, wizardName, onClose }: WizardPanelProps) {
  const { kit, model, texts } = useEav();
  const words = texts.wizard;
  const confirm = useConfirm();
  const wizard = useWizardSteps({ entityName, wizardName, onFinish: onClose });
  const { form, steps, step, actions, work, runningAction } = wizard;
  const { values, getValues, setValues } = wizard;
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
            <kit.Button
              key={key}
              intent="primary"
              disabled={work !== null}
              busy={runningAction === key}
              onClick={() => void wizard.goOn(key)}
            >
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
          isDisabled: work !== null || at > index,
        }))}
        currentKey={step.key}
        onSelect={wizard.goBackTo}
        doneLabel={words.done}
      >
        <WizardMessages messages={wizard.messages} onClose={wizard.closeMessage} />
        <CurrentRecordContext.Provider
          value={{ ...toCurrentRecord(model, form), values, getValues, setValues }}
        >
          {work === 'entering' ? (
            <kit.Loading label={texts.loading} shape="form" />
          ) : (
            <StepContent step={step} form={form} />
          )}
        </CurrentRecordContext.Provider>
      </kit.Steps>
    </kit.Dialog>
  );
}

function StepContent({ step, form }: { step: TabModel; form: RecordFormState }) {
  const { settings } = step;
  const panel = getControlName(settings);
  if (!panel) return <FormColumns tab={step} state={form} recordId={null} place="step" />;
  const { logicalName } = form.entity;
  return <PanelSlot name={panel} place="step" settings={settings} entityName={logicalName} />;
}
