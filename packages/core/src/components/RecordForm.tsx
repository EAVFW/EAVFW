import { useRecordForm } from '../data/useRecordForm';
import type { RecordFormOptions, RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { SectionModel, TabModel } from '../model/types';
import { RecordField } from './RecordField';
import { RecordTable } from './RecordTable';

export type RecordFormProps = RecordFormOptions;

/** A manifest form, drawn with the active UI kit. */
export function RecordForm(props: RecordFormProps) {
  const { kit, model, texts, navigation } = useEav();
  const state = useRecordForm(props);
  const { entity, form, errors } = state;
  const entityTitle = model.title(entity);

  if (state.isLoading) return <kit.Loading label={texts.loading} />;
  if (state.loadError) {
    return (
      <kit.Message intent="error" title={texts.notLoaded}>
        {state.loadError.message}
      </kit.Message>
    );
  }

  const name = state.record?.[model.primaryField(entity)] as string | undefined;
  const onSave = async () => {
    const result = await state.save();
    if (result.ok && !props.recordId) {
      navigation.navigate(navigation.recordUrl(entity.logicalName, result.id), { replace: true });
    }
  };
  const failed = Object.keys(errors.fields).length + errors.general.length > 0;

  return (
    <kit.Page
      title={props.recordId ? name || entityTitle : texts.newRecord(entityTitle)}
      eyebrow={model.title(entity, true)}
      actions={
        <kit.Button
          intent="primary"
          onClick={onSave}
          busy={state.isSaving}
          disabled={state.isSaving || (!state.isDirty && !!props.recordId)}
        >
          {state.isSaving ? texts.saving : texts.save}
        </kit.Button>
      }
    >
      {failed && (
        <kit.Message intent="error" title={texts.notSaved}>
          {errors.general.join(' ')}
        </kit.Message>
      )}
      {state.isSaved && !state.isDirty && <kit.Message intent="success" title={texts.saved} />}
      {form.unsupported.length > 0 && (
        <kit.Message intent="warning" title={texts.unsupported}>
          {form.unsupported.join(', ')}
        </kit.Message>
      )}
      {form.tabs.length === 1 ? (
        <TabContent tab={form.tabs[0]} state={state} recordId={props.recordId} />
      ) : (
        <kit.Tabs
          label={entityTitle}
          items={form.tabs.map((tab) => ({
            key: tab.key,
            title: tab.title,
            hasErrors: tabFields(tab).some((field) => errors.fields[field.logicalName]),
            content: <TabContent tab={tab} state={state} recordId={props.recordId} />,
          }))}
        />
      )}
    </kit.Page>
  );
}

const tabFields = (tab: TabModel) =>
  tab.columns.flatMap((column) => column.sections.flatMap((section) => section.fields));

interface ContentProps {
  state: RecordFormState;
  recordId?: string;
}

function TabContent({ tab, ...props }: ContentProps & { tab: TabModel }) {
  const { kit } = useEav();
  const columns = tab.columns.map((column) => (
    <div key={column.key}>
      {column.sections.map((section) => (
        <Section key={section.key} section={section} {...props} />
      ))}
    </div>
  ));
  return columns.length > 1 ? <kit.Columns>{columns}</kit.Columns> : <>{columns}</>;
}

function Section({ section, state, recordId }: ContentProps & { section: SectionModel }) {
  const { kit, texts } = useEav();
  return (
    <>
      {section.fields.length > 0 && (
        <kit.Section title={section.title}>
          {section.fields.map((field) => (
            <RecordField
              key={field.key}
              entityName={state.entity.logicalName}
              field={field}
              values={state.values}
              errors={state.errors.fields[field.logicalName] ?? []}
              onChange={state.setValue}
            />
          ))}
        </kit.Section>
      )}
      {section.related.map((related) =>
        recordId ? (
          <RecordTable
            key={related.key}
            entityName={related.entityName}
            viewName={related.viewName}
            hideColumn={related.lookupName}
            filter={[`${related.lookupName} eq ${recordId}`, related.filter]
              .filter(Boolean)
              .join(' and ')}
            createDefaults={{ [related.lookupName]: recordId }}
          />
        ) : (
          <kit.Message key={related.key} intent="info" title={related.title}>
            {texts.saveFirst}
          </kit.Message>
        ),
      )}
    </>
  );
}
