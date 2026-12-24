import { useState } from 'react';
import type { IRecord } from '@eavfw/manifest';

import { RecordDialog } from '../components/RecordDialog';
import { useLookup } from '../data/useLookup';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import type { FieldProps, LookupOption } from '../kit';
import { FormChoice } from './FormChoice';
import { useRecordLink } from './useRecordLink';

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
  /** The link to the chosen record is drawn elsewhere. */
  isLinkHidden?: boolean;
  /** Forms a new record can be made with. Leave empty for the entity's first form. */
  formNames: string[];
  onDraft: (draft: Values) => void;
}

/** Where the making of a new record has come to. */
type Creation = 'none' | 'choosingForm' | { formName: string | undefined };

/** Search, choose or clear a record, open it, or make a new one that is saved with this one. */
export function LookupPicker(props: LookupPickerProps) {
  const { entityName, record, draft, filter, canCreate, formNames, onDraft, ...rest } = props;
  const { isLinkHidden, ...field } = rest;
  const { kit, model, texts } = useEav();
  const entity = model.get(entityName);
  const [creation, setCreation] = useState<Creation>('none');
  const id = draft ? null : field.value;
  const lookup = useLookup({ entityName, selectedId: id, selectedRecord: record, filter });

  /** What the field pointed at before its name was erased. */
  const [erased, setErased] = useState<Pick<LookupPickerProps, 'value' | 'draft'> | null>(null);
  const undoErase = () => {
    if (erased?.draft) onDraft(erased.draft);
    else if (erased) field.onChange(erased.value);
    setErased(null);
  };
  const search = (text: string) => {
    lookup.setSearch(text);
    if (text.trim() !== '') undoErase();
    else if (!erased && (id !== null || draft)) {
      setErased({ value: id, draft });
      field.onChange(null);
    }
  };
  const close = () => {
    undoErase();
    lookup.setIsOpen(false);
  };
  const choose = (option: LookupOption | null) => {
    if (option) lookup.remember(option);
    setErased(null);
    lookup.setIsOpen(false);
    field.onChange(option?.id ?? null);
  };
  /** An erased name clears the field, and does so at once. Anything else that was not chosen is forgotten. */
  const leave = () => {
    if (lookup.search?.trim() === '') choose(null);
    else close();
  };
  const create = () => {
    close();
    setCreation(formNames.length > 1 && !draft ? 'choosingForm' : { formName: formNames[0] });
  };
  const draftLabel = draft && String(draft[model.primaryField(entity)] || texts.unnamed);
  const label = draftLabel ?? lookup.selectedLabel;
  const link = useRecordLink(entityName, id, { [model.primaryField(entity)]: label });
  return (
    <>
      <kit.LookupField
        {...field}
        link={isLinkHidden ? undefined : link}
        value={draft ? DRAFT_ID : id}
        selectedLabel={label}
        options={lookup.options}
        isLoading={lookup.isLoading}
        isOpen={lookup.isOpen}
        onOpenChange={(isOpen) => (isOpen ? lookup.setIsOpen(true) : close())}
        onLeave={leave}
        search={lookup.search}
        onSearch={search}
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
      {creation === 'choosingForm' && (
        <FormChoice
          entity={entity}
          formNames={formNames}
          onChoose={(formName) => setCreation({ formName })}
          onClose={() => setCreation('none')}
        />
      )}
      {typeof creation === 'object' && (
        <RecordDialog
          entityName={entityName}
          formName={creation.formName}
          defaults={draft ?? undefined}
          onClose={() => setCreation('none')}
          onDone={(values) => {
            onDraft(values);
            setCreation('none');
          }}
        />
      )}
    </>
  );
}
