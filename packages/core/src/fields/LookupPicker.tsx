import { useState } from 'react';
import type { IRecord } from '@eavfw/manifest';

import { RecordDialog } from '../components/RecordDialog';
import { useLookup } from '../data/useLookup';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import type { FieldLink, FieldProps, LookupOption } from '../kit';
import { FormChoice } from './FormChoice';

/** Stands in for the id of a record that is saved together with this one. */
const DRAFT_ID = 'new';

export interface LookupPickerProps extends FieldProps<string> {
  /** The kind of record to choose. */
  entityName: string;
  /** The chosen record, when it is known already. */
  record?: IRecord | null;
  /** A new record that is saved together with this one. */
  draft: Values | null;
  /** Offers only the records that fit. */
  filter?: string;
  canCreate: boolean;
  /** Forms a new record can be made with. Leave empty for the entity's first form. */
  formNames: string[];
  onDraft: (draft: Values) => void;
}

/** Search, choose or clear a record, open it, or make a new one that is saved with this one. */
export function LookupPicker(props: LookupPickerProps) {
  const { entityName, record, draft, filter, canCreate, formNames, onDraft, ...field } = props;
  const { kit, model, navigation, texts } = useEav();
  const entity = model.get(entityName);
  /** The form a new record is made with; `null` until one is chosen, `false` when none is made. */
  const [creating, setCreating] = useState<{ formName?: string } | null | false>(false);
  const id = draft ? null : field.value;
  const lookup = useLookup({ entityName, selectedId: id, selectedRecord: record, filter });

  const choose = (option: LookupOption | null) => {
    if (option) lookup.remember(option);
    lookup.setIsOpen(false);
    field.onChange(option?.id ?? null);
  };
  /** An erased name clears the field. Anything else that was not chosen is forgotten. */
  const leave = () => {
    if (lookup.search?.trim() === '') choose(null);
    else lookup.setIsOpen(false);
  };
  const create = () => {
    lookup.setIsOpen(false);
    setCreating(formNames.length > 1 && !draft ? null : { formName: formNames[0] });
  };
  const draftLabel = draft && String(draft[model.primaryField(entity)] || texts.unnamed);
  const label = draftLabel ?? lookup.selectedLabel;
  const link: FieldLink | undefined = id
    ? {
        href: navigation.recordUrl(entity.logicalName, id),
        label: texts.fields.open(label || model.title(entity)),
        onNavigate: navigation.navigate,
      }
    : undefined;
  return (
    <>
      <kit.LookupField
        {...field}
        link={link}
        value={draft ? DRAFT_ID : id}
        selectedLabel={label}
        options={lookup.options}
        isLoading={lookup.isLoading}
        isOpen={lookup.isOpen}
        onOpenChange={lookup.setIsOpen}
        onLeave={leave}
        search={lookup.search}
        onSearch={lookup.setSearch}
        onSelect={choose}
        onCreate={canCreate ? create : null}
        texts={{
          search: texts.search(model.title(entity, true)),
          clear: texts.clear,
          empty: lookup.error ? texts.notLoaded : texts.noMatches,
          loading: texts.loading,
          choose: texts.choose,
          create: texts.commands.create,
        }}
      />
      {creating === null && (
        <FormChoice
          entity={entity}
          formNames={formNames}
          onChoose={(formName) => setCreating({ formName })}
          onClose={() => setCreating(false)}
        />
      )}
      {creating && (
        <RecordDialog
          entityName={entityName}
          formName={creating.formName}
          defaults={draft ?? undefined}
          onClose={() => setCreating(false)}
          onDone={(values) => {
            onDraft(values);
            setCreating(false);
          }}
        />
      )}
    </>
  );
}
