import { useMessages, useRecordForm } from '@eavfw/core';

import { TaskField } from './TaskField';

interface TaskFormProps {
  id: string;
  onClose: () => void;
}

/** The tabs, the sections, the rules and the checks come from the form in the manifest. */
export function TaskForm({ id, onClose }: TaskFormProps) {
  const form = useRecordForm({ entityName: 'task', recordId: id });
  const { show } = useMessages();
  const save = async () => {
    const result = await form.save();
    if (result.ok) show({ key: 'saved', intent: 'success', title: 'Saved' });
  };
  if (form.isLoading) return <p>Loading</p>;
  return (
    <>
      <button onClick={onClose}>Back</button>
      <button disabled={!form.isDirty || form.isSaving} onClick={() => void save()}>
        Save
      </button>
      {form.loadError && <p role="alert">{form.loadError.message}</p>}
      {form.errors.general.map((error) => (
        <p key={error} role="alert">
          {error}
        </p>
      ))}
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
    </>
  );
}
