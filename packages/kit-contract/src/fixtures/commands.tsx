import type { Command, KnownIcon, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { Box, LONG_TEXT } from './shared';

export function makeCommand(
  record: Recorder,
  label: string,
  icon: KnownIcon | null = null,
  changes: Partial<Command> = {},
): Command {
  return {
    key: label,
    label,
    icon,
    isDisabled: false,
    isBusy: false,
    onRun: () => record('onRun')(label),
    more: null,
    ...changes,
  };
}

export const backCommand = (record: Recorder) => makeCommand(record, 'Tilbage', 'back');

export const makeSaveCommand = (record: Recorder, changes: Partial<Command> = {}) =>
  makeCommand(record, 'Gem', 'save', {
    more: {
      label: 'Flere måder at gemme på',
      commands: [makeCommand(record, 'Gem og luk', 'saveAndClose')],
    },
    ...changes,
  });

/** New, save and delete, as on a list with nothing selected. */
export const makePageCommands = (record: Recorder): Command[] => [
  makeCommand(record, 'Opret', 'add'),
  makeSaveCommand(record, { isDisabled: true }),
  makeCommand(record, 'Slet', 'delete', { isDisabled: true }),
];

const bar = (kit: UiKit, back: Command | null, commands: Command[]) => (
  <kit.CommandBar
    label="Kommandoer"
    back={back}
    commands={commands}
    texts={{ overflow: 'Flere kommandoer' }}
  />
);

export const TWELVE = [
  'Kopiér',
  'Udskriv',
  'Del',
  'Arkivér',
  'Gendan',
  'Send',
  'Forny',
  'Reservér',
  'Afslut',
  'Flet',
  'Eksportér',
  'Importér',
];

export const commandBar: Fixture[] = [
  {
    name: 'Tilbage, opret, gem og slet',
    render: (kit, record) =>
      bar(kit, backCommand(record), [
        makeCommand(record, 'Opret', 'add'),
        makeSaveCommand(record),
        makeCommand(record, 'Slet', 'delete'),
      ]),
  },
  {
    name: 'Slået fra og i gang',
    render: (kit, record) =>
      bar(kit, backCommand(record), [
        makeCommand(record, 'Opret', 'add', { isDisabled: true }),
        makeSaveCommand(record, { isBusy: true }),
        makeCommand(record, 'Slet', 'delete'),
      ]),
  },
  {
    name: '12 kommandoer på smal plads',
    render: (kit, record) => (
      <Box width={340}>
        {bar(
          kit,
          backCommand(record),
          TWELVE.map((label) => makeCommand(record, label)),
        )}
      </Box>
    ),
  },
  {
    name: 'Valg i overløb',
    render: (kit, record) => (
      <Box width={200}>
        {bar(kit, null, [
          makeCommand(record, 'Opret udlån', 'add'),
          makeCommand(record, 'Forny udlån'),
          makeSaveCommand(record),
        ])}
      </Box>
    ),
  },
  {
    name: 'Uden tilbage',
    render: (kit, record) => bar(kit, null, [makeCommand(record, 'Opret udlån', 'add')]),
  },
  { name: 'Ingen kommandoer', render: (kit) => bar(kit, null, []) },
  {
    name: 'Lang tekst',
    render: (kit, record) => (
      <Box width={340}>
        {bar(kit, null, [makeCommand(record, 'Opret', 'add'), makeCommand(record, LONG_TEXT)])}
      </Box>
    ),
  },
];
