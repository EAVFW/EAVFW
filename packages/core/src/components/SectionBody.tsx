import type { RecordFormState } from '../data/useRecordForm';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { resolveText } from '../expressions';
import type { SectionModel } from '../model/types';
import { getControlName } from '../model/gapParts';
import { PanelSlot } from '../panels/PanelSlot';
import { HtmlBlock } from './HtmlBlock';
import { RecordField } from './RecordField';

export interface SectionBodyProps {
  section: SectionModel;
  state: RecordFormState;
  /** Makes the ids of its fields unique on the page. */
  idBase: string;
  place: 'section' | 'step';
}

/** What is inside the card of a section: a panel the app has registered, HTML, or fields. */
export function SectionBody({ section, state, idBase, place }: SectionBodyProps) {
  const scope = useExpressionScope(state.values);
  const { settings, fields } = section;
  const panel = getControlName(settings);
  if (panel) {
    return (
      <PanelSlot
        name={panel}
        place={place}
        settings={settings}
        entityName={state.entity.logicalName}
      />
    );
  }
  if (typeof settings.html === 'string')
    return <HtmlBlock html={resolveText(settings.html, scope)} />;
  return (
    <>
      {fields.map((field) => (
        <RecordField key={field.key} idBase={idBase} field={field} state={state} />
      ))}
    </>
  );
}
