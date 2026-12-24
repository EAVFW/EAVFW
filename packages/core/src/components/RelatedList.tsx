import { useEffect } from 'react';

import { useRecordList } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { buildCommands } from '../model/commands';
import { joinFilters } from '../model/listModel';
import type { RelatedModel } from '../model/types';
import { GapMessage } from './GapMessage';
import { RecordTable } from './RecordTable';
import { useListActions } from './useListActions';

export interface RelatedListProps {
  related: RelatedModel;
  recordId: string;
}

/** Records that point back at this one, with their own commands and selection. */
export function RelatedList({ related, recordId }: RelatedListProps) {
  const { kit, model, preset, texts, session } = useEav();
  const { entityName, lookupName, viewName, title } = related;
  const list = useRecordList({
    entityName,
    viewName,
    filter: joinFilters([`${lookupName} eq ${recordId}`, related.filter]),
  });
  const { entity, isBusy } = list;
  const words = texts.commands;
  const { create, remove, messages, dialog } = useListActions(
    list,
    words.createOf(model.title(entity)),
    { [lookupName]: recordId },
  );
  useEffect(() => (isBusy ? session.startTask() : undefined), [isBusy, session]);

  const ribbon =
    related.ribbon ?? (list.viewName ? entity.views?.[list.viewName]?.ribbon : undefined);
  return (
    <kit.Section
      title={preset.sectionTitles ? title : null}
      fillsHeight={false}
      toolbar={
        <kit.CommandBar
          label={`${title}: ${words.commands}`}
          back={null}
          commands={buildCommands([create, remove], ribbon)}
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
        <RecordTable list={list} fillsHeight={false} />
      )}
      {dialog}
    </kit.Section>
  );
}
