import type { CardItem, CardsProps } from '@eavfw/core/kit';

import type { Fixture } from '../types';
import { makeCommand } from './commands';
import { Box, LONG_TEXT, LONG_WORD } from './shared';
import { PAGER } from './table';

const card = (id: string, title: string, changes: Partial<CardItem> = {}): CardItem => ({
  id,
  title,
  href: `/boeger/${id}`,
  lines: [
    { key: 'author', label: 'Forfatter', content: 'Anna Holm' },
    { key: 'shelf', label: 'Placering', content: 'B12' },
  ],
  subtitle: null,
  commands: null,
  ...changes,
});

const drawCards =
  (changes: Partial<CardsProps>): Fixture['render'] =>
  (kit, record) => (
    <Box width={340}>
      <kit.Cards
        label="Bøger"
        items={[]}
        isLoading={false}
        loadingLabel="Henter"
        emptyText="Ingen bøger"
        pager={null}
        onNavigate={record('onNavigate')}
        {...changes}
      />
    </Box>
  );

export const cards: Fixture[] = [
  {
    name: 'To bøger',
    render: (kit, record) =>
      drawCards({
        items: [
          card('1', 'Havets stemmer', {
            subtitle: 'Roman fra 2019',
            commands: (
              <kit.CommandBar
                label="Kommandoer til Havets stemmer"
                back={null}
                commands={[makeCommand(record, 'Udlån')]}
                texts={{ overflow: 'Flere kommandoer' }}
              />
            ),
          }),
          card('2', 'Det stille fyr'),
        ],
        pager: PAGER?.(kit, record, 0),
      })(kit, record),
  },
  { name: 'Ingen', render: drawCards({}) },
  { name: 'Henter', render: drawCards({ isLoading: true }) },
  {
    name: 'Lange tekster',
    render: drawCards({
      items: [
        card('1', LONG_TEXT, { lines: [{ key: 'a', label: LONG_WORD, content: LONG_WORD }] }),
      ],
    }),
  },
];
