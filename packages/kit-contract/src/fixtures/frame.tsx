import type { FrameProps, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { backCommand, makeCommand, makePageCommands, makeSaveCommand } from './commands';
import { drawNavigation, drawTopBar } from './frameParts';
import { makeLookup } from './lookup';
import { Keep, makeField } from './shared';
import { drawTable, makeRows, PAGER } from './table';

const LABELS = {
  title: 'Titel',
  summary: 'Beskrivelse',
  author: 'Forfatter',
};

function recordHeader(kit: UiKit, record: Recorder) {
  return (
    <kit.PageHeader title="Havets stemmer" subtitle="Bøger" isTitleHidden={false}>
      <kit.Tabs
        idBase="post"
        label="Bog"
        items={[
          { key: 'general', title: 'Generelt', errorHint: null, disabledHint: null },
          { key: 'loans', title: 'Udlån', errorHint: null, disabledHint: null },
        ]}
        selectedKey="general"
        onSelect={record('onSelect')}
      />
    </kit.PageHeader>
  );
}

function recordBody(kit: UiKit, record: Recorder) {
  return (
    <div role="tabpanel" id="post-panel" aria-labelledby="post-tab-general">
      <kit.Columns
        columns={[
          {
            key: 'left',
            content: (
              <kit.Section title={null} fillsHeight={false} toolbar={null}>
                <Keep initial={'Havets stemmer' as string | null}>
                  {(value, setValue) => (
                    <kit.TextField
                      {...makeField('post-title', LABELS.title, value, setValue)}
                      required
                    />
                  )}
                </Keep>
                <Keep initial={'En roman om et fyr og dem, der passede det.' as string | null}>
                  {(value, setValue) => (
                    <kit.MultilineField
                      {...makeField('post-summary', LABELS.summary, value, setValue)}
                      rows={3}
                    />
                  )}
                </Keep>
              </kit.Section>
            ),
          },
          {
            key: 'right',
            content: (
              <kit.Section title={null} fillsHeight={false} toolbar={null}>
                {makeLookup(kit, record, { id: 'post-author', label: LABELS.author, value: '1' })}
              </kit.Section>
            ),
          },
        ]}
      />
    </div>
  );
}

const listBody = (kit: UiKit, record: Recorder) => (
  <kit.Section title={null} fillsHeight toolbar={null}>
    {drawTable(kit, record, { rows: makeRows(100), fillsHeight: true, pager: PAGER })}
  </kit.Section>
);

function draw(kit: UiKit, record: Recorder, changes: Partial<FrameProps>, isOpen = true) {
  const size = changes.size ?? 'wide';
  return (
    <Keep initial={isOpen}>
      {(isNavigationOpen, setIsNavigationOpen) => {
        const change = (next: boolean) => {
          record('onOpenChange')(next);
          setIsNavigationOpen(next);
        };
        return (
          <kit.Frame
            size={size}
            topBar={drawTopBar(kit, record, {
              size,
              navigationToggle: {
                label: 'Vis eller skjul navigationen',
                isOpen: isNavigationOpen,
                onToggle: () => change(!isNavigationOpen),
              },
            })}
            navigation={drawNavigation(kit, record, {
              size,
              isOpen: isNavigationOpen,
              onOpenChange: change,
            })}
            commands={
              <kit.CommandBar
                label="Kommandoer"
                back={backCommand(record)}
                commands={[
                  makeCommand(record, 'Opret', 'add'),
                  makeSaveCommand(record, { isDisabled: true }),
                ]}
                texts={{ overflow: 'Flere kommandoer' }}
              />
            }
            messages={null}
            progress={<kit.Progress label="Henter" isActive={false} />}
            header={recordHeader(kit, record)}
            contentFillsHeight={false}
            {...changes}
          >
            {changes.children ?? recordBody(kit, record)}
          </kit.Frame>
        );
      }}
    </Keep>
  );
}

const listPage = (kit: UiKit, record: Recorder): Partial<FrameProps> => ({
  commands: (
    <kit.CommandBar
      label="Kommandoer"
      back={backCommand(record)}
      commands={makePageCommands(record)}
      texts={{ overflow: 'Flere kommandoer' }}
    />
  ),
  header: <kit.PageHeader title="Bøger" subtitle={null} isTitleHidden />,
  contentFillsHeight: true,
  children: listBody(kit, record),
});

const longRecord = (kit: UiKit) => (
  <div role="tabpanel" id="post-panel" aria-labelledby="post-tab-general">
    <kit.Section title="Noter" fillsHeight={false} toolbar={null}>
      <div style={{ height: 1600 }}>Skrevet af personalet.</div>
    </kit.Section>
  </div>
);

/** Every one is a whole page, so the size of the window matters. */
export const frame: Fixture[] = [
  { name: 'Post', render: (kit, record) => draw(kit, record, {}) },
  {
    name: 'Post, navigation foldet sammen',
    render: (kit, record) => draw(kit, record, {}, false),
  },
  { name: 'Liste', render: (kit, record) => draw(kit, record, listPage(kit, record)) },
  {
    name: 'Liste, navigation foldet sammen',
    render: (kit, record) => draw(kit, record, listPage(kit, record), false),
  },
  {
    name: 'Lang post med besked og fremdrift',
    render: (kit, record) =>
      draw(kit, record, {
        messages: (
          <kit.Message
            intent="success"
            title="Gemt"
            close={{ label: 'Luk', onClose: () => record('onClose')() }}
          />
        ),
        progress: <kit.Progress label="Henter" isActive />,
        children: longRecord(kit),
      }),
  },
  {
    name: 'Smal post',
    render: (kit, record) => draw(kit, record, { size: 'narrow' }, false),
  },
  {
    name: 'Smal liste, navigation åben',
    render: (kit, record) => draw(kit, record, { ...listPage(kit, record), size: 'narrow' }),
  },
  {
    name: 'Uden bruger',
    render: (kit, record) =>
      draw(kit, record, {
        topBar: drawTopBar(kit, record, { user: null, navigationToggle: null }),
        navigation: null,
        commands: null,
        header: null,
        children: <kit.Message intent="info" title="Log ind for at se samlingen" close={null} />,
      }),
  },
];
