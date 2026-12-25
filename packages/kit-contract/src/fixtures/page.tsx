import type { SectionProps, TabItem, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { makeCommand } from './commands';
import { Box, Keep, LONG_TEXT, LONG_WORD, makeField } from './shared';
import { drawTable, makeRows, PAGER } from './table';

const tab = (title: string, changes: Partial<TabItem> = {}): TabItem => ({
  key: title,
  title,
  errorHint: null,
  disabledHint: null,
  ...changes,
});

function drawTabs(kit: UiKit, record: Recorder, items: TabItem[]) {
  return (
    <Keep initial={items[0]?.key ?? ''}>
      {(selectedKey, setSelectedKey) => (
        <>
          <kit.Tabs
            idBase="faner"
            label="Bog"
            items={items}
            selectedKey={selectedKey}
            onSelect={(key) => {
              record('onSelect')(key);
              setSelectedKey(key);
            }}
          />
          <div role="tabpanel" id="faner-panel" aria-labelledby={`faner-tab-${selectedKey}`} />
        </>
      )}
    </Keep>
  );
}

const THREE_TABS = [tab('Generelt'), tab('Udlån'), tab('Historik')];

export const tabs: Fixture[] = [
  { name: 'Tre faner', render: (kit, record) => drawTabs(kit, record, THREE_TABS) },
  {
    name: 'Fejl og låst fane',
    render: (kit, record) =>
      drawTabs(kit, record, [
        tab('Generelt', { errorHint: 'Har fejl' }),
        tab('Udlån', { disabledHint: 'Kan åbnes, når posten er gemt' }),
        tab('Historik'),
      ]),
  },
  {
    name: 'Mange faner på smal plads',
    render: (kit, record) => (
      <Box width={340}>
        {drawTabs(
          kit,
          record,
          Array.from({ length: 12 }, (_, index) => tab(`Kapitel ${index + 1}`)),
        )}
      </Box>
    ),
  },
  {
    name: 'Lang titel',
    render: (kit, record) => drawTabs(kit, record, [tab(LONG_TEXT), tab(LONG_WORD)]),
  },
];

export const pageHeader: Fixture[] = [
  {
    name: 'Titel og undertitel',
    render: (kit) => (
      <kit.PageHeader title="Havets stemmer" subtitle="Bøger" isTitleHidden={false} />
    ),
  },
  {
    name: 'Kun titel',
    render: (kit) => <kit.PageHeader title="Bøger" subtitle={null} isTitleHidden={false} />,
  },
  {
    name: 'Skjult titel',
    render: (kit) => <kit.PageHeader title="Bøger" subtitle={null} isTitleHidden />,
  },
  {
    name: 'Med faner',
    render: (kit, record) => (
      <kit.PageHeader title="Havets stemmer" subtitle="Bøger" isTitleHidden={false}>
        {drawTabs(kit, record, THREE_TABS)}
      </kit.PageHeader>
    ),
  },
  {
    name: 'Lang titel',
    render: (kit) => (
      <Box width={340}>
        <kit.PageHeader
          title={`${LONG_WORD} ${LONG_TEXT}`}
          subtitle={LONG_TEXT}
          isTitleHidden={false}
        />
      </Box>
    ),
  },
];

const card = (
  kit: UiKit,
  title: string | null,
  text: string,
  changes: Partial<SectionProps> = {},
) => (
  <kit.Section title={title} fillsHeight={false} toolbar={null} {...changes}>
    <div>{text}</div>
  </kit.Section>
);

export const section: Fixture[] = [
  { name: 'Med titel', render: (kit) => card(kit, 'Udgivelse', 'Udgivet i 1987.') },
  { name: 'Uden titel', render: (kit) => card(kit, null, 'Udgivet i 1987.') },
  {
    name: 'Med navn udenfor',
    render: (kit) => (
      <kit.FieldFrame {...makeField('udgave', 'Udgave', null, () => undefined)}>
        {card(kit, null, 'Udgivet i 1987.', { labelledBy: 'udgave-label' })}
      </kit.FieldFrame>
    ),
  },
  {
    name: 'Tom',
    render: (kit) => <kit.Section title={null} fillsHeight={false} toolbar={null} />,
  },
  {
    name: 'Med kommandoer',
    render: (kit, record) =>
      card(kit, 'Udlån', 'Bogen er hjemme.', {
        toolbar: (
          <kit.CommandBar
            label="Udlån: Kommandoer"
            back={null}
            commands={[makeCommand(record, 'Opret udlån', 'add')]}
            texts={{ overflow: 'Flere kommandoer' }}
          />
        ),
      }),
  },
  {
    name: 'Fylder højden med en tabel',
    render: (kit, record) => (
      <Box height={420}>
        <kit.Section title={null} fillsHeight toolbar={null}>
          {drawTable(kit, record, { rows: makeRows(100), fillsHeight: true, pager: PAGER })}
        </kit.Section>
      </Box>
    ),
  },
  {
    name: 'Med egen bredde',
    render: (kit) => card(kit, 'Udgivelse', 'Udgivet i 1987.', { css: { width: '200px' } }),
  },
  { name: 'Lang tekst', render: (kit) => card(kit, LONG_TEXT, `${LONG_WORD} ${LONG_TEXT}`) },
];

export const columns: Fixture[] = [
  {
    name: 'Én kolonne',
    render: (kit) => (
      <kit.Columns columns={[{ key: 'a', content: card(kit, 'Generelt', 'Alene i rækken.') }]} />
    ),
  },
  {
    name: 'To kolonner',
    render: (kit) => (
      <kit.Columns
        columns={[
          { key: 'a', content: card(kit, 'Generelt', 'Til venstre.') },
          { key: 'b', content: card(kit, 'Udgivelse', LONG_TEXT) },
        ]}
      />
    ),
  },
  {
    name: 'To kort i samme kolonne',
    render: (kit) => (
      <kit.Columns
        columns={[
          {
            key: 'a',
            content: (
              <>
                {card(kit, 'Generelt', 'Øverst.')}
                {card(kit, 'Noter', 'Nederst.')}
              </>
            ),
          },
          { key: 'b', content: card(kit, 'Udgivelse', `${LONG_TEXT} ${LONG_TEXT}`) },
        ]}
      />
    ),
  },
  {
    name: 'Smal plads',
    render: (kit) => (
      <Box width={340}>
        <kit.Columns
          columns={[
            { key: 'a', content: card(kit, 'Generelt', 'Øverst.') },
            { key: 'b', content: card(kit, 'Udgivelse', 'Nederst.') },
          ]}
        />
      </Box>
    ),
  },
];

const stackOf = (kit: UiKit, record: Recorder, labels: string[]) =>
  labels.map((label) => (
    <kit.Button key={label} onClick={() => record('onClick')(label)}>
      {label}
    </kit.Button>
  ));

export const stack: Fixture[] = [
  ...(['start', 'end', 'between'] as const).map((align) => ({
    name: `Række, ${{ start: 'fra start', end: 'mod slutning', between: 'spredt' }[align]}`,
    render: (kit: UiKit, record: Recorder) => (
      <kit.Stack direction="row" align={align}>
        {stackOf(kit, record, ['Første', 'Anden'])}
      </kit.Stack>
    ),
  })),
  {
    name: 'Kolonne',
    render: (kit, record) => (
      <kit.Stack direction="column" align="start">
        {stackOf(kit, record, ['Første', 'Anden', 'Tredje'])}
      </kit.Stack>
    ),
  },
  {
    name: 'Række, den sidste fylder',
    render: (kit, record) => (
      <kit.Stack direction="row" align="fill">
        {stackOf(kit, record, ['Første', 'Anden'])}
      </kit.Stack>
    ),
  },
  {
    name: 'Række på smal plads',
    render: (kit, record) => (
      <Box width={240}>
        <kit.Stack direction="row" align="start">
          {stackOf(kit, record, ['Første knap', 'Anden knap', 'Tredje knap'])}
        </kit.Stack>
      </Box>
    ),
  },
];
