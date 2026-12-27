import { useEffect, useRef } from 'react';
import {
  CommandScope,
  CurrentRecordContext,
  toCurrentRecord,
  useCommandScope,
  useDelete,
  useEav,
  useMessages,
  useNavigation,
  useRecordForm,
  useSaveAndGo,
  useUnsavedChanges,
} from '@eavfw/core';
import type { RecordFormState } from '@eavfw/core';

import { DeleteQuestion } from './DeleteQuestion';
import { TaskField } from './TaskField';
import { makeCommand, Toolbar } from './Toolbar';
import { UnsavedQuestion } from './UnsavedQuestion';

/** The tabs, the sections, the rules and the checks come from the form in the manifest. */
export function TaskForm({ recordId }: { recordId?: string }) {
  const { model, texts } = useEav();
  const { navigate, listUrl } = useNavigation();
  const form = useRecordForm({ entityName: 'task', recordId });
  const saveAndGo = useSaveAndGo(form);
  const save = () => saveAndGo(recordId ? null : 'record');
  const unsaved = useUnsavedChanges({ ...form, save: () => saveAndGo(null) });
  const deletion = useDelete('task', recordId ? [recordId] : []);
  useSavedMessage(form);
  const fields = useFocusOnError(form);
  const cannotSave = form.isSaving || (recordId !== undefined && !form.isDirty);
  const { save: saveLabel, delete: deleteLabel } = texts.commands;
  const scope = useCommandScope({
    standard: [
      makeCommand('save', saveLabel, () => void save(), cannotSave),
      ...(recordId ? [makeCommand('delete', deleteLabel, deletion.ask, deletion.isDeleting)] : []),
    ],
    ribbon: form.form.ribbon,
    values: form.values,
  });
  if (form.isLoading) return <p>{texts.loading}</p>;
  if (form.loadError && !form.record) return <p role="alert">{form.loadError.message}</p>;
  return (
    <CurrentRecordContext.Provider value={{ ...toCurrentRecord(model, form), save }}>
      <CommandScope scope={scope}>
        <h1>{String(form.record?.name ?? texts.newRecord(model.title(form.entity)))}</h1>
        <Toolbar commands={scope.commands} />
        <DeleteQuestion
          deletion={deletion}
          count={1}
          onDone={() => {
            unsaved.discard();
            navigate(listUrl('task'), { replace: true });
          }}
        />
        <UnsavedQuestion unsaved={unsaved} />
        <WhatIsWrong form={form} />
        <form
          ref={fields}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          {form.tabs.map((tab) => (
            <fieldset key={tab.key}>
              <legend>{tab.title}</legend>
              {tab.columns
                .flatMap(({ sections }) => sections)
                .flatMap((section) => section.fields)
                .map((field) => (
                  <TaskField key={field.key} field={field} form={form} />
                ))}
            </fieldset>
          ))}
          {/* With it Enter in a field saves. The button to press is in the toolbar. */}
          <button type="submit" hidden disabled={cannotSave} />
        </form>
      </CommandScope>
    </CurrentRecordContext.Provider>
  );
}

/** Says that it is saved, whatever saved it: the button, a command of the manifest or the app. */
function useSavedMessage({ outcome, isDirty }: RecordFormState): void {
  const { texts } = useEav();
  const { show, close } = useMessages();
  useEffect(() => {
    if (isDirty) close('saved');
    else if (outcome === 'saved') show({ key: 'saved', intent: 'success', title: texts.saved });
  }, [outcome, isDirty, show, close, texts]);
}

/** Goes to the first field that is wrong when a save has failed. */
function useFocusOnError({ outcome, isSaving }: RecordFormState) {
  const fields = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (outcome !== 'failed' || isSaving) return;
    fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [outcome, isSaving]);
  return fields;
}

/** Errors at a field are drawn there. These are the rest. */
function WhatIsWrong({ form }: { form: RecordFormState }) {
  const { model, texts } = useEav();
  if (form.outcome !== 'failed') return null;
  const drawn = form.tabs.flatMap(({ columns }) =>
    columns.flatMap(({ sections }) => sections.flatMap(({ fields }) => fields)),
  );
  const elsewhere = Object.entries(form.errors.fields)
    .filter(([name]) => !drawn.some((field) => field.logicalName === name))
    .map(([name, errors]) => [model.findField(form.entity, name)?.label, ...errors].join(' '));
  return (
    <p role="alert">{[`${texts.notSaved}.`, ...form.errors.general, ...elsewhere].join(' ')}</p>
  );
}
