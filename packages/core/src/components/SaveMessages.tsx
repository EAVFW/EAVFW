import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { EntityModel } from '../model/EntityModel';
import { getFields } from '../model/formModel';
import type { TabModel } from '../model/types';
import type { Texts } from '../texts';

export interface SaveMessagesProps {
  state: RecordFormState;
  /** The one that is shown. */
  tab: TabModel | null;
}

/** How the last save of a record went, or why the record is not shown. */
export function SaveMessages({ state, tab }: SaveMessagesProps) {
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
