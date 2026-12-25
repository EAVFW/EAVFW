import type { PagerProps, PickerProps, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { Box, Keep, LONG_TEXT, LONG_WORD } from './shared';
import { COLUMNS, drawTable, makeRows, PAGER } from './table';

const [firstColumn, ...otherColumns] = COLUMNS;

const SORTED_AND_FILTERED = [
  { ...firstColumn, sort: 'ascending' as const, filterHint: 'Filtreret', icon: 'entity' as const },
  ...otherColumns,
];

const TWELVE_COLUMNS = Array.from({ length: 12 }, (_, index) => ({
  ...firstColumn,
  key: `c${index}`,
  label: `Kolonne ${index + 1}`,
}));

const EXTREME_ROWS = [
  { title: LONG_TEXT, author: LONG_WORD, id: 'long' },
  { title: '<ingen navn>', author: '', id: 'empty' },
].map(({ id, title, author }) => ({
  id,
  label: title,
  href: `#${id}`,
  cells: [
    { key: 'title', content: title, href: `#${id}` },
    { key: 'author', content: author, href: null },
    { key: 'pages', content: '', href: null },
    { key: 'shelf', content: author, href: null },
  ],
}));

export const table: Fixture[] = [
  {
    name: 'Dobbeltklik åbner, overskriften åbner panelet',
    render: (kit, record) => drawTable(kit, record, { pager: PAGER }),
  },
  {
    name: 'Klik åbner, overskriften sorterer',
    render: (kit, record) =>
      drawTable(kit, record, { openOn: 'click', onSort: record('onSort'), pager: PAGER }),
  },
  {
    name: 'Sorteret, filtreret og valgt',
    render: (kit, record) =>
      drawTable(kit, record, {
        columns: SORTED_AND_FILTERED,
        onSort: record('onSort'),
        selectedIds: ['2', '3'],
      }),
  },
  {
    name: 'Alle valgt',
    render: (kit, record) => drawTable(kit, record, { selectedIds: ['1', '2', '3', '4', '5'] }),
  },
  {
    name: 'Kun visning',
    render: (kit, record) => drawTable(kit, record, { isSelectable: false, hasPanel: false }),
  },
  { name: 'Ingen rækker', render: (kit, record) => drawTable(kit, record, { rows: [] }) },
  { name: 'Én række', render: (kit, record) => drawTable(kit, record, { rows: makeRows(1) }) },
  {
    name: '100 rækker i fast højde',
    render: (kit, record) => (
      <Box height={400}>
        {drawTable(kit, record, { rows: makeRows(100), fillsHeight: true, pager: PAGER })}
      </Box>
    ),
  },
  {
    name: 'Henter første gang',
    render: (kit, record) => drawTable(kit, record, { rows: [], isLoading: true }),
  },
  {
    name: 'Henter igen',
    render: (kit, record) => drawTable(kit, record, { isLoading: true }),
  },
  {
    name: '12 kolonner på smal plads',
    render: (kit, record) => (
      <Box width={340} height={300}>
        {drawTable(kit, record, {
          columns: TWELVE_COLUMNS,
          rows: makeRows(20).map((row) => ({
            ...row,
            cells: TWELVE_COLUMNS.map(({ key }) => ({ key, content: row.label, href: null })),
          })),
          fillsHeight: true,
        })}
      </Box>
    ),
  },
  {
    name: 'Lange og tomme tekster',
    render: (kit, record) => drawTable(kit, record, { rows: EXTREME_ROWS }),
  },
];

const PAGER_TEXTS = { first: 'Første side', previous: 'Forrige side', next: 'Næste side' };

const drawPager = (kit: UiKit, record: Recorder, props: Partial<PagerProps>) => (
  <kit.Pager
    summary="101 - 200 af 240 (0 valgt)"
    current="Side 2"
    onFirst={() => record('onFirst')()}
    onPrevious={() => record('onPrevious')()}
    onNext={() => record('onNext')()}
    texts={PAGER_TEXTS}
    {...props}
  />
);

export const pager: Fixture[] = [
  { name: 'Midt i listen', render: (kit, record) => drawPager(kit, record, {}) },
  {
    name: 'Første side',
    render: (kit, record) =>
      drawPager(kit, record, {
        summary: '1 - 100 af 240 (2 valgt)',
        current: 'Side 1',
        onFirst: null,
        onPrevious: null,
      }),
  },
  {
    name: 'Sidste side',
    render: (kit, record) =>
      drawPager(kit, record, {
        summary: '201 - 240 af 240 (0 valgt)',
        current: 'Side 3',
        onNext: null,
      }),
  },
  {
    name: 'Ingen poster',
    render: (kit, record) =>
      drawPager(kit, record, {
        summary: '0 - 0 af 0 (0 valgt)',
        current: 'Side 1',
        onFirst: null,
        onPrevious: null,
        onNext: null,
      }),
  },
];

const VIEWS = ['Alle bøger', 'Udlånte bøger', 'Bøger til kassation'];

const drawPicker = (kit: UiKit, record: Recorder, props: Partial<PickerProps>, names = VIEWS) => (
  <Keep initial={names[0] ?? ''}>
    {(selectedKey, setSelectedKey) => (
      <kit.Picker
        label="Visning"
        isLabelHidden={false}
        options={names.map((name) => ({ key: name, label: name }))}
        selectedKey={selectedKey}
        onSelect={(key) => {
          record('onSelect')(key);
          setSelectedKey(key);
        }}
        {...props}
      />
    )}
  </Keep>
);

export const picker: Fixture[] = [
  { name: 'Med etiket', render: (kit, record) => drawPicker(kit, record, {}) },
  {
    name: 'Skjult etiket',
    render: (kit, record) => drawPicker(kit, record, { isLabelHidden: true }),
  },
  { name: 'Ét valg', render: (kit, record) => drawPicker(kit, record, {}, ['Alle bøger']) },
  {
    name: 'Lange valg på smal plads',
    render: (kit, record) => (
      <Box width={240}>{drawPicker(kit, record, {}, [LONG_TEXT, LONG_WORD])}</Box>
    ),
  },
];

const drawSearch = (kit: UiKit, record: Recorder, initial: string) => (
  <Keep initial={initial}>
    {(value, setValue) => (
      <kit.Search
        label="Søg i bøger"
        value={value}
        onChange={(next) => {
          record('onChange')(next);
          setValue(next);
        }}
      />
    )}
  </Keep>
);

export const search: Fixture[] = [
  { name: 'Tom', render: (kit, record) => drawSearch(kit, record, '') },
  { name: 'Med tekst', render: (kit, record) => drawSearch(kit, record, 'havet') },
];
