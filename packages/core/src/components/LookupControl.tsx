import { useState } from 'react';
import type { IRecord } from '@eavfw/manifest';

import { getLookupDraft } from '../data/formEdits';
import { useLookup } from '../data/useLookup';
import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { FieldProps, LookupOption } from '../kit';
import { getNavigationName } from '../model/EntityModel';
import { getDialogFormName } from '../model/formModel';
import type { FieldModel } from '../model/types';
import { RecordDialog } from './RecordDialog';

/** Stands in for the id of a record that is saved together with this one. */
const DRAFT_ID = 'new';

export interface LookupControlProps extends FieldProps<string> {
  field: FieldModel;
  entityName: string;
  state: RecordFormState;
}

/** Search, choose or clear a record, or make a new one that is saved together with this one. */
export function LookupControl({ field, entityName, state, ...props }: LookupControlProps) {
  const { kit, model, texts } = useEav();
  const entity = model.get(entityName);
  const [isCreating, setIsCreating] = useState(false);
  const draft = getLookupDraft(state.values, field);
  const lookup = useLookup(
    entityName,
    draft ? undefined : (props.value ?? undefined),
    state.values[getNavigationName(field.logicalName)] as IRecord | null | undefined,
  );
  const choose = (option: LookupOption | null) => {
    if (option) lookup.remember(option);
    lookup.setIsOpen(false);
    props.onChange(option?.id ?? null);
  };
  /** An erased name clears the field. Anything else that was not chosen is forgotten. */
  const leave = () => {
    if (lookup.search?.trim() === '') choose(null);
    else lookup.setIsOpen(false);
  };
  const draftLabel = draft && String(draft[model.primaryField(entity)] || texts.unnamed);
  return (
    <>
      <kit.LookupField
        {...props}
        value={draft ? DRAFT_ID : props.value}
        selectedLabel={draftLabel ?? lookup.selectedLabel}
        options={lookup.options}
        isLoading={lookup.isLoading}
        isOpen={lookup.isOpen}
        onOpenChange={lookup.setIsOpen}
        onLeave={leave}
        search={lookup.search}
        onSearch={lookup.setSearch}
        onSelect={choose}
        onCreate={() => {
          lookup.setIsOpen(false);
          setIsCreating(true);
        }}
        texts={{
          search: texts.search(model.title(entity, true)),
          clear: texts.clear,
          empty: lookup.error ? texts.notLoaded : texts.noMatches,
          loading: texts.loading,
          choose: texts.choose,
          create: texts.commands.create,
        }}
      />
      {isCreating && (
        <RecordDialog
          entityName={entityName}
          formName={getDialogFormName(entity, field.attribute)}
          defaults={draft ?? undefined}
          onClose={() => setIsCreating(false)}
          onDone={(values) => {
            state.setDraft(field, values);
            setIsCreating(false);
          }}
        />
      )}
    </>
  );
}
