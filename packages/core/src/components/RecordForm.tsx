import { useMemo, useState } from 'react';

import { CommandScope, useCommandScope } from '../commands/useCommandScope';
import { useRecordForm } from '../data/useRecordForm';
import type { RecordFormOptions } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { PageInfoContext } from '../hooks/useAppInfo';
import { CurrentRecordContext, toCurrentRecord } from '../hooks/useCurrentRecord';
import { useWizardForNew } from '../hooks/useWizard';
import { buildSaveCommand, joinRibbons } from '../model/commands';
import { readAddressValues } from '../model/startValues';
import { usePageContent } from '../useSession';
import { WizardCommands } from '../wizards/WizardCommands';
import { FormContent } from './FormContent';
import { FormPicker } from './FormPicker';
import { FormTabs } from './FormTabs';
import { GapMessage } from './GapMessage';
import { SaveMessages } from './SaveMessages';
import { UnsavedDialog } from './UnsavedDialog';
import { useFormTabs } from './useFormTabs';
import { useSaveAndGo } from './useSaveAndGo';

export type RecordFormProps = Omit<RecordFormOptions, 'isDraft'>;

/**
 * The page of one record. Another record is another page, so nothing is carried over. A record that
 * has just been created keeps its page when the address follows, so nothing typed is lost.
 */
export function RecordForm(props: RecordFormProps) {
  const { entityName, recordId = NEW, formName = '' } = props;
  const [page, setPage] = useState({ number: 0, entityName, recordId, formName });
  const [createdId, setCreatedId] = useState<string | null>(null);
  const isSameForm = page.entityName === entityName && page.formName === formName;
  const startOver = () => {
    setCreatedId(null);
    setPage((old) => ({ number: old.number + 1, entityName, recordId, formName }));
  };
  if (!isSameForm || page.recordId !== recordId) {
    if (isSameForm && page.recordId === NEW && recordId === createdId) {
      setPage({ ...page, recordId });
    } else {
      startOver();
    }
  }
  return (
    <RecordPage key={page.number} {...props} onCreated={setCreatedId} onStartOver={startOver} />
  );
}

const NEW = 'new';

const TAB_PARAM = 'tabName';

interface RecordPageProps extends RecordFormProps {
  /** Before the address changes to the one of the new record. */
  onCreated: (id: string) => void;
  /** Shows an empty form at the address of new records. */
  onStartOver: () => void;
}

function RecordPage({ onCreated, onStartOver, ...props }: RecordPageProps) {
  const { kit, model, texts, navigation } = useEav();
  const [formName, setFormName] = useState(props.formName);
  const state = useRecordForm({ ...props, formName });
  const tabs = useFormTabs(state, navigation.getParam(TAB_PARAM));
  const saveAndGo = useSaveAndGo(state, { onCreated, onStartOver });
  const [isAskingToStartOver, setIsAskingToStartOver] = useState(false);
  const { entity, record, form, isLoading, isSaving, isDirty } = state;
  const name = entity.logicalName;
  const entityTitle = model.title(entity);
  const openWizard = useWizardForNew(name);
  const createAnother = () => {
    if (props.recordId) {
      navigation.navigate(
        navigation.createUrl(name, readAddressValues(model, entity, navigation.getParam)),
      );
    } else if (isDirty) {
      setIsAskingToStartOver(true);
    } else {
      onStartOver();
    }
  };
  const recordTitle = record && String(record[model.primaryField(entity)] || texts.unnamed);

  const save = () => saveAndGo(props.recordId ? null : 'record');
  const scope = useCommandScope({
    standard: [
      {
        key: 'new',
        label: texts.commands.create,
        icon: 'add',
        isDisabled: false,
        isBusy: false,
        onRun: openWizard ?? createAnother,
        more: null,
      },
      buildSaveCommand(texts.commands, {
        isDisabled: !isDirty || isSaving,
        isBusy: isSaving,
        onSave: () => void save(),
        onSaveAndClose: () => void saveAndGo('back'),
      }),
    ],
    ribbon: joinRibbons(form.ribbon, tabs.selected?.settings.ribbon),
    values: state.values,
  });
  const info = useMemo(
    () => ({ entityName: name, recordId: state.recordId, viewName: null }),
    [name, state.recordId],
  );
  usePageContent({
    ...info,
    title: recordTitle ?? entityTitle,
    commands: scope.commands,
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
        <FormPicker entity={entity} formName={form.name} onSelect={setFormName} />
      </kit.PageHeader>
    ),
    messages: (
      <>
        <SaveMessages state={state} tab={tabs.selected} />
        <GapMessage entityName={name} part="forms" name={form.name} />
      </>
    ),
    contentFillsHeight: false,
    isBusy: isLoading || isSaving,
    unsaved: isDirty ? { save: async () => (await saveAndGo(null)).ok } : null,
  });

  if (isLoading) return <kit.Loading label={texts.loading} shape="form" />;
  if (props.recordId && !record) return null;
  return (
    <PageInfoContext.Provider value={info}>
      <CurrentRecordContext.Provider value={{ ...toCurrentRecord(model, state), save }}>
        <CommandScope scope={scope}>
          <WizardCommands entityName={name} place="form" />
          <FormContent key={form.name} state={state} tabs={tabs} recordId={record?.id ?? null} />
        </CommandScope>
      </CurrentRecordContext.Provider>
      <UnsavedDialog
        isOpen={isAskingToStartOver}
        isSaving={false}
        onSave={() => {
          setIsAskingToStartOver(false);
          void saveAndGo('new');
        }}
        onLeave={onStartOver}
        onStay={() => setIsAskingToStartOver(false)}
      />
    </PageInfoContext.Provider>
  );
}
