import { useEav, useRecordForm, useSaveAndGo } from '@eavfw/core';

import { TaskField } from './TaskField';

export function DealForm({ recordId }: { recordId?: string }) {
  const { model, texts } = useEav();
  const form = useRecordForm({ entityName: 'deal', recordId });
  const saveAndGo = useSaveAndGo(form);
  if (form.isLoading) return <p>{texts.loading}</p>;
  if (form.loadError && !form.record) return <p role="alert">{form.loadError.message}</p>;
  return (
    <main>
      <h1>{String(form.record?.name ?? texts.newRecord(model.title(form.entity)))}</h1>
      <button disabled={form.isSaving} onClick={() => void saveAndGo('back')}>
        Save and close
      </button>
      {form.outcome === 'failed' && (
        <p role="alert">{[texts.notSaved, ...form.errors.general].join('. ')}</p>
      )}
      {form.tabs.map((tab) => (
        <fieldset key={tab.key}>
          <legend>{tab.title}</legend>
          {tab.columns
            .flatMap(({ sections }) => sections)
            .flatMap(({ fields }) => fields)
            .map((field) => (
              <TaskField key={field.key} field={field} form={form} />
            ))}
        </fieldset>
      ))}
    </main>
  );
}
