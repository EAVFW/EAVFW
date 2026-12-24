import { useOpenQuestion } from '../hooks/useConfirm';
import { useWizard } from '../hooks/useWizard';
import { WizardPanel } from '../wizards/WizardPanel';
import { ConfirmDialog } from './ConfirmDialog';

/** What code anywhere in the app can open over the page. Part of the frame, so it is there once. */
export function SessionDialogs() {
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
      <ConfirmDialog
        isOpen={question !== null}
        title={question?.title ?? ''}
        text={question?.text ?? ''}
        confirmLabel={question?.confirmLabel ?? ''}
        intent="primary"
        onConfirm={() => question?.answer(true)}
        onCancel={() => question?.answer(false)}
      />
    </>
  );
}
