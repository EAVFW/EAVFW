import { useMemo } from 'react';
import type { IRecord } from '@eavfw/manifest';

import { CommandScope, useCommandScope } from '../commands/useCommandScope';
import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { CurrentListContext, toCurrentList } from '../hooks/useCurrentList';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { getCardColumns, getCardRibbon } from '../model/cardModel';
import { formatValue } from '../model/formatValue';
import type { ListColumnModel } from '../model/types';
import { getView } from '../model/viewSettings';
import { ListPager } from './ListPager';

/** The records of a list for a narrow window, each with its own commands. */
export function RecordCards({ list }: { list: RecordListState }) {
  const { kit, model, texts, preset, navigation } = useEav();
  const { entity, columns, records } = list;
  const { title, subtitle, lines } = useMemo(() => getCardColumns(columns), [columns]);
  const toText = (column: ListColumnModel | null, record: IRecord) =>
    column ? formatValue(model, column.field, record, texts, preset.cellFormat) : '';
  return (
    <kit.Cards
      label={model.title(entity, true)}
      items={records.map((record) => {
        const name = toText(title, record) || texts.unnamed;
        return {
          id: record.id,
          title: name,
          subtitle: toText(subtitle, record) || null,
          href: navigation.recordUrl(entity.logicalName, record.id),
          lines: lines.map((column) => ({
            key: column.key,
            label: column.label,
            content: toText(column, record),
          })),
          commands: <CardCommands list={list} record={record} name={name} />,
        };
      })}
      onNavigate={navigation.navigate}
      isLoading={list.isLoading}
      loadingLabel={texts.loading}
      emptyText={list.error ? texts.notLoaded : texts.noRecords}
      pager={<ListPager list={list} canSelect={false} />}
    />
  );
}

interface CardCommandsProps {
  list: RecordListState;
  record: IRecord;
  name: string;
}

/** To a command, a card is a list where its record alone is selected. */
function CardCommands({ list, record, name }: CardCommandsProps) {
  const { kit, texts } = useEav();
  const words = texts.commands;
  const values = useExpressionScope(record);
  const ribbon = getCardRibbon(getView(list.entity, list.viewName)?.ribbon, values);
  const scope = useCommandScope({ standard: [], ribbon, values: record });
  return (
    <CurrentListContext.Provider value={toCurrentList({ ...list, selectedIds: [record.id] })}>
      <CommandScope scope={scope}>
        {scope.commands.length > 0 && (
          <kit.CommandBar
            label={`${name}: ${words.commands}`}
            back={null}
            commands={scope.commands}
            texts={{ overflow: words.moreCommands }}
          />
        )}
      </CommandScope>
    </CurrentListContext.Provider>
  );
}
