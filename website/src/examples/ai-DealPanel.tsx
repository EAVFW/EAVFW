import { useMemo } from 'react';
import {
  CommandScope,
  CurrentRecordContext,
  toCurrentRecord,
  useCommandScope,
  useDelete,
  useEav,
  useNavigation,
  usePageContent,
  useRecordForm,
  useSaveAndGo,
  useUnsavedChanges,
} from '@eavfw/core';
import type { RecordFormState } from '@eavfw/core';

import { DeleteQuestion } from '../../../examples/own-ui/DeleteQuestion';
import { Link } from '../../../examples/own-ui/Link';
import { TaskField } from '../../../examples/own-ui/TaskField';
import { makeCommand, Toolbar } from '../../../examples/own-ui/Toolbar';
import { UnsavedQuestion } from '../../../examples/own-ui/UnsavedQuestion';

/** The open deal. The list beside it stays as it is. */
export function DealPanel({ recordId }: { recordId?: string }) {
  const { model, texts } = useEav();
  const { navigate, listUrl } = useNavigation();
  const form = useRecordForm({ entityName: 'deal', recordId });
  const saveAndGo = useSaveAndGo(form);
  const save = () => saveAndGo(recordId ? null : 'record');
  const unsaved = useUnsavedChanges({ ...form, save: () => saveAndGo(null) });
  const deletion = useDelete('deal', recordId ? [recordId] : []);
  useOpenRecord('deal', recordId);
  const isUnchanged = recordId !== undefined && !form.isDirty;
  const { save: saveLabel, delete: deleteLabel } = texts.commands;
  const scope = useCommandScope({
    standard: [
      makeCommand('save', saveLabel, () => void save(), form.isSaving || isUnchanged),
      ...(recordId ? [makeCommand('delete', deleteLabel, deletion.ask, deletion.isDeleting)] : []),
    ],
    ribbon: form.form.ribbon,
    values: form.values,
  });
  const title = String(form.record?.name ?? texts.newRecord(model.title(form.entity)));
  if (form.isLoading) return <p>{texts.loading}</p>;
  if (form.loadError && !form.record) return <p role="alert">{form.loadError.message}</p>;
  return (
    <CurrentRecordContext.Provider value={{ ...toCurrentRecord(model, form), save }}>
      <CommandScope scope={scope}>
        <aside aria-label={title}>
          <header>
            <h2>{title}</h2>
            <Link href={listUrl('deal')}>{texts.close}</Link>
          </header>
          {form.tabs
            .flatMap(({ columns }) => columns)
            .flatMap(({ sections }) => sections)
            .flatMap(({ fields }) => fields)
            .map((field) => (
              <TaskField key={field.key} field={field} form={form} />
            ))}
          <Outcome form={form} />
          <Toolbar commands={scope.commands} />
        </aside>
        <UnsavedQuestion unsaved={unsaved} />
        <DeleteQuestion
          deletion={deletion}
          count={1}
          onDone={() => {
            unsaved.discard();
            navigate(listUrl('deal'), { replace: true });
          }}
        />
      </CommandScope>
    </CurrentRecordContext.Provider>
  );
}

/** Tells core which record the page shows, so a workflow in the ribbon starts for that record. */
function useOpenRecord(entityName: string, recordId: string | null = null): void {
  const page = useMemo(
    () => ({
      entityName,
      recordId,
      viewName: null,
      commands: [],
      header: null,
      messages: null,
      contentFillsHeight: false,
      isBusy: false,
      unsaved: null,
    }),
    [entityName, recordId],
  );
  usePageContent(page);
}

/** How the last save went. What is wrong with a field is written at the field. */
function Outcome({ form }: { form: RecordFormState }) {
  const { texts } = useEav();
  if (form.outcome === 'saved' && !form.isDirty) return <p role="status">{texts.saved}</p>;
  if (form.outcome !== 'failed') return null;
  return <p role="alert">{[`${texts.notSaved}.`, ...form.errors.general].join(' ')}</p>;
}
