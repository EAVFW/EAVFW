import { useEffect } from 'react';

import { CommandScope, useCommandScope } from '../commands/useCommandScope';
import { useRecordList } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { CurrentListContext, toCurrentList } from '../hooks/useCurrentList';
import { useCurrentRecord } from '../hooks/useCurrentRecord';
import { joinFilters } from '../model/listModel';
import type { RelatedModel } from '../model/types';
import { getView } from '../model/viewSettings';
import { GapMessage } from './GapMessage';
import { ListContent } from './ListContent';
import { useListActions } from './useListActions';
import { useQuickCreate } from './useQuickCreate';

export interface RelatedListProps {
  related: RelatedModel;
  /** Null until it is saved. */
  recordId: string | null;
}

/**
 * Records that point back at this one, with their own commands and selection. New ones can be
 * filled in here and saved together with it, when the ribbon says `new: { supportQuickCreate }`.
 */
export function RelatedList({ related, recordId }: RelatedListProps) {
  const { kit, model, preset, texts, session } = useEav();
  const { entityName, pointBack, lookupName, viewName, title } = related;
  const list = useRecordList({
    entityName,
    viewName,
    filter: joinFilters([pointBack.getFilter(recordId ?? ''), related.filter]),
    isPaused: !recordId,
  });
  const { entity, isBusy } = list;
  const ribbon = related.ribbon ?? getView(entity, list.viewName)?.ribbon;
  const quick = useQuickCreate(list, ribbon, lookupName);
  const words = texts.commands;
  const { create, remove, messages, dialog } = useListActions(
    list,
    words.createOf(model.title(entity)),
    pointBack.getStartValues(recordId ?? ''),
    quick.formName ? quick.open : undefined,
  );
  useEffect(() => (isBusy ? session.startTask() : undefined), [isBusy, session]);
  const values = useCurrentRecord()?.values;
  const scope = useCommandScope({ standard: [create, remove], ribbon, values });
  if (!recordId && !quick.formName) {
    return (
      <kit.Message intent="info" title={title} close={null}>
        {texts.saveFirst}
      </kit.Message>
    );
  }
  return (
    <kit.Section
      title={preset.sectionTitles ? title : null}
      fillsHeight={false}
      toolbar={
        <kit.CommandBar
          label={`${title}: ${words.commands}`}
          back={null}
          commands={scope.commands}
          texts={{ overflow: words.moreCommands }}
        />
      }
    >
      {messages}
      <GapMessage
        entityName={entityName}
        part="views"
        name={list.viewName}
        unused={related.ribbon ? 'ribbon' : undefined}
      />
      {list.isHidden ? (
        <kit.Message intent="warning" title={texts.noAccess} close={null} />
      ) : (
        <CurrentListContext.Provider value={toCurrentList(list)}>
          <CommandScope scope={scope}>
            {quick.records}
            {recordId && <ListContent list={list} fillsHeight={false} />}
          </CommandScope>
        </CurrentListContext.Provider>
      )}
      {dialog}
      {quick.dialog}
    </kit.Section>
  );
}
