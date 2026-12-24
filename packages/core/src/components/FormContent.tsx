import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { SectionModel, TabModel } from '../model/types';
import { getControlName } from '../model/gapParts';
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
    <FormColumns tab={selected} state={state} idBase={idBase} recordId={recordId} place="section" />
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
  /** Makes the ids of the fields unique on the page. */
  idBase: string;
  recordId: string | null;
  place: SectionBodyProps['place'];
}

/** The columns of a tab or of a wizard's step, with their sections. */
export function FormColumns({ tab, ...rest }: FormColumnsProps) {
  const { kit } = useEav();
  return (
    <kit.Columns
      key={tab.key}
      columns={tab.columns.map((column) => ({
        key: column.key,
        content: column.sections.map((section) => (
          <FormSection key={section.key} section={section} {...rest} />
        )),
      }))}
    />
  );
}

interface FormSectionProps extends Omit<FormColumnsProps, 'tab'> {
  section: SectionModel;
}

/** A card with fields, then one for each related list. An empty section is an empty card. */
function FormSection({ section, recordId, ...body }: FormSectionProps) {
  const { kit, preset, texts } = useEav();
  const { fields, related, title, settings } = section;
  const hasBody = fields.length > 0 || !!settings.control || !!settings.html;
  return (
    <>
      {(hasBody || related.length === 0) && (
        <kit.Section
          title={(preset.sectionTitles && title) || null}
          fillsHeight={false}
          toolbar={null}
        >
          <SectionBody section={section} {...body} />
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
