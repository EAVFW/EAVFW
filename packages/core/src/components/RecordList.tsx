import { useMemo } from 'react';

import { CommandScope, useCommandScope } from '../commands/useCommandScope';
import { useRecordList } from '../data/useRecordList';
import type { RecordListOptions } from '../data/useRecordList';
import { useEav } from '../EavProvider';
import { PageInfoContext } from '../hooks/useAppInfo';
import { CurrentListContext, toCurrentList } from '../hooks/useCurrentList';
import { useWizardForNew } from '../hooks/useWizard';
import { buildSaveCommand } from '../model/commands';
import type { SaveState } from '../model/commands';
import { getViews } from '../model/listModel';
import { readAddressValues } from '../model/startValues';
import { usePageContent } from '../useSession';
import { WizardCommands } from '../wizards/WizardCommands';
import { GapMessage } from './GapMessage';
import { ListContent } from './ListContent';
import { useListActions } from './useListActions';
import { ViewPicker } from './ViewPicker';

/** The list page of an entity. Another view is another page, so nothing is carried over. */
export function RecordList(props: RecordListOptions) {
  return <ListPage key={`${props.entityName}/${props.viewName ?? ''}`} {...props} />;
}

function ListPage(props: RecordListOptions) {
  const { kit, model, user, preset, texts, navigation } = useEav();
  const list = useRecordList(props);
  const { entity, viewName, isHidden } = list;
  const name = entity.logicalName;
  const title = model.title(entity, true);
  const actions = useListActions(
    list,
    texts.commands.create,
    readAddressValues(model, entity, navigation.getParam),
    useWizardForNew(name) ?? undefined,
  );
  const hasPicker = getViews(entity, user).length > 1;

  const scope = useCommandScope({
    standard: [actions.create, buildSaveCommand(texts.commands, NOTHING_TO_SAVE), actions.remove],
    ribbon: viewName && entity.views?.[viewName]?.ribbon,
  });
  const wantedView = props.viewName ?? null;
  const info = useMemo(
    () => ({ entityName: name, recordId: null, viewName: wantedView }),
    [name, wantedView],
  );
  usePageContent({
    ...info,
    title,
    commands: scope.commands,
    header: <kit.PageHeader title={title} subtitle={null} isTitleHidden={!preset.showListTitle} />,
    messages: (
      <>
        {isHidden && <kit.Message intent="warning" title={texts.noAccess} close={null} />}
        {actions.messages}
        <GapMessage entityName={name} part="views" name={viewName} />
      </>
    ),
    contentFillsHeight: true,
    isBusy: actions.isBusy,
    unsaved: null,
  });

  if (isHidden) return null;
  return (
    <kit.Section
      title={null}
      fillsHeight
      toolbar={
        (hasPicker || preset.showListSearch) && (
          <kit.Stack direction="row" align="between">
            {hasPicker && <ViewPicker entityName={name} viewName={viewName} />}
            {preset.showListSearch && (
              <kit.Search
                label={texts.search(title)}
                value={list.search}
                onChange={list.setSearch}
              />
            )}
          </kit.Stack>
        )
      }
    >
      <PageInfoContext.Provider value={info}>
        <CurrentListContext.Provider value={toCurrentList(list)}>
          <CommandScope scope={scope}>
            <WizardCommands entityName={name} place="list" />
            <ListContent list={list} fillsHeight />
          </CommandScope>
        </CurrentListContext.Provider>
      </PageInfoContext.Provider>
      {actions.dialog}
    </kit.Section>
  );
}

const doNothing = () => undefined;

/** Shown so the commands keep their places from list to record. There is nothing to save here. */
const NOTHING_TO_SAVE: SaveState = {
  isDisabled: true,
  isBusy: false,
  onSave: doNothing,
  onSaveAndClose: doNothing,
};
