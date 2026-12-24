import type { StepItem } from '@eavfw/core/kit';

import type { Fixture } from '../types';
import { Box, Keep, LONG_TEXT, LONG_WORD } from './shared';

const step = (title: string, changes: Partial<StepItem> = {}): StepItem => ({
  key: title,
  title,
  isDone: false,
  isDisabled: false,
  ...changes,
});

const drawSteps =
  (items: StepItem[], start: string): Fixture['render'] =>
  (kit, record) => (
    <Box width={340}>
      <Keep initial={start}>
        {(currentKey, setCurrentKey) => (
          <kit.Steps
            label="Nyt udlån"
            items={items}
            currentKey={currentKey}
            doneLabel="Udført"
            onSelect={(key) => {
              record('onSelect')(key);
              setCurrentKey(key);
            }}
          >
            <p>Her er {currentKey}</p>
          </kit.Steps>
        )}
      </Keep>
    </Box>
  );

export const steps: Fixture[] = [
  {
    name: 'Midtvejs',
    render: drawSteps(
      [step('Låner', { isDone: true }), step('Bog'), step('Kvittering', { isDisabled: true })],
      'Bog',
    ),
  },
  { name: 'Lange titler', render: drawSteps([step(LONG_TEXT), step(LONG_WORD)], LONG_WORD) },
];

export const tiles: Fixture[] = [
  {
    name: 'Tre fliser',
    render: (kit, record) => (
      <kit.Tiles
        label="Apps"
        items={['Udlån', 'Indkøb', LONG_WORD].map((title) => ({
          key: title,
          title,
          href: `/${title}`,
          icon: 'entity',
        }))}
        onNavigate={record('onNavigate')}
      />
    ),
  },
];

export const htmlContent: Fixture[] = [
  {
    name: 'Afsnit, liste og link',
    render: (kit) => (
      <Box width={340}>
        <kit.HtmlContent
          html={`<p>Lån op til <strong>ti bøger</strong>.</p><ul><li>${LONG_WORD}</li></ul><p><a href="/regler">Læs reglerne</a></p>`}
        />
      </Box>
    ),
  },
];
