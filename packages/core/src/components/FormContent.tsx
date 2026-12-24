import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { SectionModel } from '../model/types';
import { RecordField } from './RecordField';
import { RelatedList } from './RelatedList';
import type { FormTabsState } from './useFormTabs';

export interface FormContentProps {
  state: RecordFormState;
  tabs: FormTabsState;
  /** Null until the record is saved. */
  recordId: string | null;
  /** Whether there is a strip that names the panel. */
  hasStrip?: boolean;
}

/** The selected tab. The others are not drawn, so their lists are not fetched. */
export function FormContent({ state, tabs, recordId, hasStrip = true }: FormContentProps) {
  const { kit } = useEav();
  const { selected, idBase } = tabs;
  if (!selected) return null;
  const content = (
    <kit.Columns
      key={selected.key}
      columns={selected.columns.map((column) => ({
        key: column.key,
        content: column.sections.map((section) => (
          <FormSection
            key={section.key}
            section={section}
            state={state}
            idBase={idBase}
            recordId={recordId}
          />
        )),
      }))}
    />
  );
  if (!hasStrip) return content;
  return (
    <div role="tabpanel" id={`${idBase}-panel`} aria-labelledby={`${idBase}-tab-${selected.key}`}>
      {content}
    </div>
  );
}

interface FormSectionProps {
  section: SectionModel;
  state: RecordFormState;
  idBase: string;
  recordId: string | null;
}

/** A card with fields, then one for each related list. An empty section is an empty card. */
function FormSection({ section, state, idBase, recordId }: FormSectionProps) {
  const { kit, preset, texts } = useEav();
  const { fields, related, title } = section;
  return (
    <>
      {(fields.length > 0 || related.length === 0) && (
        <kit.Section
          title={(preset.sectionTitles && title) || null}
          fillsHeight={false}
          toolbar={null}
        >
          {fields.map((field) => (
            <RecordField key={field.key} idBase={idBase} field={field} state={state} />
          ))}
        </kit.Section>
      )}
      {related.map((list) =>
        recordId ? (
          <RelatedList key={list.key} related={list} recordId={recordId} />
        ) : (
          <kit.Message key={list.key} intent="info" title={list.title} close={null}>
            {texts.saveFirst}
          </kit.Message>
        ),
      )}
    </>
  );
}
