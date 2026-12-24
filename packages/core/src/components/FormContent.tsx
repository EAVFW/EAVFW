import { useFormScripts } from '../data/useFormCode';
import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { ColumnModel, SectionModel, TabModel } from '../model/types';
import { getControlName } from '../model/controlName';
import { readStyles } from '../model/styles';
import { PanelSlot } from '../panels/PanelSlot';
import { RelatedList } from './RelatedList';
import { SectionBody } from './SectionBody';
import type { SectionBodyProps } from './SectionBody';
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
  const { selected, idBase } = tabs;
  useFormScripts(state.form);
  if (!selected) return null;
  const panel = getControlName(selected.settings);
  const content = panel ? (
    <PanelSlot
      name={panel}
      place="tab"
      settings={selected.settings}
      entityName={state.entity.logicalName}
    />
  ) : (
    <FormColumns tab={selected} state={state} recordId={recordId} place="section" />
  );
  if (!hasStrip) return content;
  return (
    <div role="tabpanel" id={`${idBase}-panel`} aria-labelledby={`${idBase}-tab-${selected.key}`}>
      {content}
    </div>
  );
}

export interface FormColumnsProps {
  tab: TabModel;
  state: RecordFormState;
  recordId: string | null;
  place: SectionBodyProps['place'];
}

/** The columns of a tab or of a wizard's step, with their sections. */
export const FormColumns = ({ tab, ...place }: FormColumnsProps) => (
  <ColumnsOfSections key={tab.key} columns={tab.columns} {...place} />
);

interface ColumnsOfSectionsProps extends Omit<FormColumnsProps, 'tab'> {
  columns: ColumnModel[];
}

function ColumnsOfSections({ columns, ...place }: ColumnsOfSectionsProps) {
  const { kit } = useEav();
  return (
    <kit.Columns
      columns={columns.map((column) => ({
        key: column.key,
        content: column.sections.map((section) => (
          <FormSection key={section.key} section={section} {...place} />
        )),
      }))}
    />
  );
}

interface FormSectionProps extends Omit<FormColumnsProps, 'tab'> {
  section: SectionModel;
}

/** A card with fields, then the columns inside it and its lists. An empty one is an empty card. */
function FormSection({ section, ...place }: FormSectionProps) {
  const { kit, preset } = useEav();
  const { fields, related, columns = [], title, settings } = section;
  const hasBody = fields.length > 0 || !!settings.control || !!settings.html;
  const isEmpty = related.length === 0 && columns.length === 0;
  return (
    <>
      {(hasBody || isEmpty) && (
        <kit.Section
          title={(preset.sectionTitles && title) || null}
          fillsHeight={false}
          toolbar={null}
          css={readStyles(settings).css}
        >
          <SectionBody section={section} state={place.state} place={place.place} />
        </kit.Section>
      )}
      {columns.length > 0 && <ColumnsOfSections columns={columns} {...place} />}
      {related.map((list) => (
        <RelatedList key={list.key} related={list} recordId={place.recordId} />
      ))}
    </>
  );
}
