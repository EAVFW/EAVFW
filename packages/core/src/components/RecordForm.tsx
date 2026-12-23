import { useEffect, useState } from 'react';

import { useRecordForm } from '../data/useRecordForm';
import type { RecordFormOptions, RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { buildCommands, buildSaveCommand } from '../model/commands';
import { getFields } from '../model/formModel';
import { readAddressValues } from '../model/startValues';
import type { PendingMessage } from '../session';
import { usePendingMessage } from '../usePendingMessage';
import { usePageContent } from '../useSession';
import { FormContent } from './FormContent';
import { FormTabs } from './FormTabs';
import { GapMessage } from './GapMessage';
import { useFormTabs } from './useFormTabs';

export type RecordFormProps = Omit<RecordFormOptions, 'isDraft'>;

/** The page of one record. Another record is another page, so nothing is carried over. */
export function RecordForm(props: RecordFormProps) {
  const { entityName, recordId = 'new', formName = '' } = props;
  return <RecordPage key={`${entityName}/${recordId}/${formName}`} {...props} />;
}

const TAB_PARAM = 'tabName';

function RecordPage(props: RecordFormProps) {
  const { kit, model, texts, navigation } = useEav();
  const state = useRecordForm(props);
  const tabs = useFormTabs(state, navigation.getParam(TAB_PARAM));
  const [pending, dismissPending] = usePendingMessage();
  const saveAndGo = useSaveAndGo(state, !props.recordId);
  const { entity, record, form, isLoading, isSaving, isDirty } = state;
  const name = entity.logicalName;
  const entityTitle = model.title(entity);
  const recordTitle = record && String(record[model.primaryField(entity)] || texts.unnamed);

  usePageContent({
    entityName: name,
    viewName: null,
    commands: buildCommands(
      [
        {
          key: 'new',
          label: texts.commands.create,
          icon: 'add',
          isDisabled: false,
          isBusy: false,
          onRun: () =>
            navigation.navigate(
              navigation.createUrl(name, readAddressValues(model, entity, navigation.getParam)),
            ),
          more: null,
        },
        buildSaveCommand(texts.commands, {
          isDisabled: !isDirty || isSaving,
          isBusy: isSaving,
          onSave: () => void saveAndGo(false),
          onSaveAndClose: () => void saveAndGo(true),
        }),
      ],
      form.ribbon,
    ),
    header: (
      <kit.PageHeader
        title={recordTitle ?? entityTitle}
        subtitle={recordTitle ? entityTitle : null}
        isTitleHidden={false}
      >
        <FormTabs
          label={entityTitle}
          state={tabs}
          onSelect={(key) => navigation.setParam(TAB_PARAM, key)}
        />
      </kit.PageHeader>
    ),
    messages: (
      <>
        <SaveMessages state={state} pending={pending} onDismissPending={dismissPending} />
        <GapMessage entityName={name} part="forms" name={form.name} />
      </>
    ),
    contentFillsHeight: false,
    isBusy: isLoading || isSaving,
    unsaved: isDirty ? { save: async () => (await state.save()).ok } : null,
  });

  if (isLoading) return <kit.Loading label={texts.loading} shape="form" />;
  if (props.recordId && !record) return null;
  return <FormContent state={state} tabs={tabs} recordId={record?.id ?? null} />;
}

/**
 * Save, then go to the new record or back. The move waits until the page has told the frame that
 * nothing is unsaved, so the user is not asked about changes that are already saved.
 */
function useSaveAndGo(state: RecordFormState, isNew: boolean) {
  const { navigation, session, texts } = useEav();
  const { createdId, entity, save } = state;
  const [next, setNext] = useState<'back' | 'record' | null>(null);
  useEffect(() => {
    if (!next) return;
    setNext(null);
    if (next === 'back') {
      navigation.back();
    } else if (createdId) {
      session.setPendingMessage({ intent: 'success', title: texts.saved });
      navigation.navigate(navigation.recordUrl(entity.logicalName, createdId), { replace: true });
    }
  }, [next, createdId, entity, navigation, session, texts]);

  return async (andClose: boolean) => {
    const { ok } = await save();
    if (ok && andClose) setNext('back');
    else if (ok && isNew) setNext('record');
  };
}

interface SaveMessagesProps {
  state: RecordFormState;
  pending: PendingMessage | null;
  onDismissPending: () => void;
}

function SaveMessages({ state, pending, onDismissPending }: SaveMessagesProps) {
  const { kit, texts } = useEav();
  const { errors, outcome, isDirty, loadError, record } = state;
  const closeOutcome = { label: texts.close, onClose: state.dismissOutcome };
  return (
    <>
      {loadError && !record && (
        <kit.Message intent="error" title={texts.notLoaded} close={null}>
          {loadError.message}
        </kit.Message>
      )}
      {outcome === 'failed' && (
        <kit.Message intent="error" title={texts.notSaved} close={closeOutcome}>
          {[...errors.general, ...getHiddenErrors(state)].join(' ')}
        </kit.Message>
      )}
      {outcome === 'saved' && (
        <kit.Message intent="success" title={texts.saved} close={closeOutcome} />
      )}
      {pending && !outcome && !isDirty && (
        <kit.Message
          intent={pending.intent}
          title={pending.title}
          close={{ label: texts.close, onClose: onDismissPending }}
        />
      )}
    </>
  );
}

/** The server may complain about a field that is not on the form. */
function getHiddenErrors({ errors, openTabs }: RecordFormState): string[] {
  const shown = getFields(openTabs).map((field) => field.logicalName);
  return Object.entries(errors.fields)
    .filter(([name]) => !shown.includes(name))
    .flatMap(([name, texts]) => texts.map((text) => `${name}: ${text}`));
}
