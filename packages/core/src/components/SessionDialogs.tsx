import { useEav } from '../EavProvider';
import { useOpenQuestion } from '../hooks/useConfirm';
import { useWizard } from '../hooks/useWizard';
import { WizardPanel } from '../wizards/WizardPanel';

/** What code anywhere in the app can open over the page. Part of the frame, so it is there once. */
export function SessionDialogs() {
  const { kit, texts } = useEav();
  const question = useOpenQuestion();
  const { current, close } = useWizard();
  return (
    <>
      {current && (
        <WizardPanel
          key={`${current.entityName}/${current.wizardName}`}
          {...current}
          onClose={close}
        />
      )}
      <kit.Dialog
        isOpen={question !== null}
        onClose={() => question?.answer(false)}
        title={question?.title ?? ''}
        size="small"
        isAlert
        footer={
          <kit.Stack direction="row" align="end">
            <kit.Button intent="primary" onClick={() => question?.answer(true)}>
              {question?.confirmLabel}
            </kit.Button>
            <kit.Button onClick={() => question?.answer(false)}>{texts.cancel}</kit.Button>
          </kit.Stack>
        }
        texts={{ close: texts.close }}
      >
        {question?.text}
      </kit.Dialog>
    </>
  );
}
