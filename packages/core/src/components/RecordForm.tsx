import { useEffect, useMemo, useState } from 'react';

import { CommandScope, useCommandScope } from '../commands/useCommandScope';
import { useRecordForm } from '../data/useRecordForm';
import type { RecordFormOptions, RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { PageInfoContext } from '../hooks/useAppInfo';
import { CurrentRecordContext, toCurrentRecord } from '../hooks/useCurrentRecord';
import { buildSaveCommand } from '../model/commands';
import type { EntityModel } from '../model/EntityModel';
import { getFields } from '../model/formModel';
import { readAddressValues } from '../model/startValues';
import type { TabModel } from '../model/types';
import type { Texts } from '../texts';
import { usePageContent } from '../useSession';
import { FormContent } from './FormContent';
import { FormTabs } from './FormTabs';
import { GapMessage } from './GapMessage';
import { UnsavedDialog } from './UnsavedDialog';
import { useFormTabs } from './useFormTabs';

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

/** Where to go when a save went well. Null to stay. */
type Goal = 'back' | 'record' | 'new' | null;

interface RecordPageProps extends RecordFormProps {
  /** Before the address changes to the one of the new record. */
  onCreated: (id: string) => void;
  /** Shows an empty form at the address of new records. */
  onStartOver: () => void;
}

function RecordPage({ onCreated, onStartOver, ...props }: RecordPageProps) {
  const { kit, model, texts, navigation } = useEav();
  const state = useRecordForm(props);
  const tabs = useFormTabs(state, navigation.getParam(TAB_PARAM));
  const [goal, setGoal] = useState<Goal>(null);
  const [isAskingToStartOver, setIsAskingToStartOver] = useState(false);
  const { entity, record, form, isLoading, isSaving, isDirty } = state;
  const name = entity.logicalName;
  const entityTitle = model.title(entity);
  const saveAndGo = (next: Goal) => {
    setGoal(next);
    return state.save();
  };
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
        onRun: createAnother,
        more: null,
      },
      buildSaveCommand(texts.commands, {
        isDisabled: !isDirty || isSaving,
        isBusy: isSaving,
        onSave: () => void save(),
        onSaveAndClose: () => void saveAndGo('back'),
      }),
    ],
    ribbon: form.ribbon,
    values: state.values,
  });
  const info = useMemo(
    () => ({ entityName: name, recordId: state.recordId, viewName: null }),
    [name, state.recordId],
  );
  usePageContent({
    ...info,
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
  useGoWhenSaved(state, goal, setGoal, { onCreated, onStartOver });

  if (isLoading) return <kit.Loading label={texts.loading} shape="form" />;
  if (props.recordId && !record) return null;
  return (
    <PageInfoContext.Provider value={info}>
      <CurrentRecordContext.Provider value={{ ...toCurrentRecord(model, state), save }}>
        <CommandScope scope={scope}>
          <FormContent state={state} tabs={tabs} recordId={record?.id ?? null} />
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

/**
 * Goes on once the save is over, unless it failed or more was typed while it was running. Call it
 * after `usePageContent`: the frame must know that nothing is unsaved, or it asks the user.
 */
function useGoWhenSaved(
  state: RecordFormState,
  goal: Goal,
  setGoal: (goal: Goal) => void,
  { onCreated, onStartOver }: Pick<RecordPageProps, 'onCreated' | 'onStartOver'>,
) {
  const { navigation } = useEav();
  const { createdId, entity, isDirty, isSaving, outcome } = state;
  useEffect(() => {
    if (!goal || isSaving || !outcome) return;
    setGoal(null);
    if (outcome === 'failed' || isDirty) return;
    if (goal === 'back') {
      navigation.back();
    } else if (goal === 'new') {
      onStartOver();
    } else if (createdId) {
      onCreated(createdId);
      navigation.navigate(navigation.recordUrl(entity.logicalName, createdId), { replace: true });
    }
  }, [
    goal,
    setGoal,
    outcome,
    isSaving,
    isDirty,
    createdId,
    entity,
    navigation,
    onCreated,
    onStartOver,
  ]);
}

interface SaveMessagesProps {
  state: RecordFormState;
  /** The one that is shown. */
  tab: TabModel | null;
}

function SaveMessages({ state, tab }: SaveMessagesProps) {
  const { kit, model, texts } = useEav();
  const { errors, outcome, loadError, record } = state;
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
          {[...errors.general, ...getUnseenErrors(state, tab, texts, model)].join(' ')}
        </kit.Message>
      )}
      {outcome === 'saved' && (
        <kit.Message intent="success" title={texts.saved} close={closeOutcome} />
      )}
    </>
  );
}

/** What is wrong with fields that are on another tab, or not on the form at all. */
function getUnseenErrors(
  { entity, errors, openTabs }: RecordFormState,
  tab: TabModel | null,
  texts: Texts,
  model: EntityModel,
) {
  return Object.entries(errors.fields).flatMap(([name, messages]) => {
    const places = openTabs.flatMap((place) =>
      getFields([place])
        .filter((field) => field.logicalName === name)
        .map((field) => ({ field, place })),
    );
    if (places.some(({ place }) => place === tab)) return [];
    if (places.length === 0) {
      const label = model.findField(entity, name)?.label ?? name;
      return messages.map((message) => `${label}: ${message}`);
    }
    const [{ field, place }] = places;
    return messages.map((message) => texts.errorInTab(field.label, place.title, message));
  });
}
