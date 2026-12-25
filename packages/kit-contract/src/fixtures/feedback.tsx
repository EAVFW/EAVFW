import type { DialogProps, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { makeCommand } from './commands';
import { DATE_TEXTS, GENRES } from './fields';
import { makeLookup } from './lookup';
import { Box, Keep, LONG_TEXT, LONG_WORD, makeField } from './shared';

const INTENTS = [
  { intent: 'info', name: 'Oplysning', title: 'Gem posten først' },
  { intent: 'success', name: 'Lykkedes', title: 'Gemt' },
  { intent: 'warning', name: 'Advarsel', title: 'Du har ikke adgang til denne liste' },
  { intent: 'error', name: 'Fejl', title: 'Posten blev ikke gemt' },
] as const;

export const message: Fixture[] = [
  ...INTENTS.map(
    ({ intent, name, title }): Fixture => ({
      name,
      render: (kit) => <kit.Message intent={intent} title={title} close={null} />,
    }),
  ),
  {
    name: 'Kan lukkes og har indhold',
    render: (kit, record) => (
      <kit.Message
        intent="error"
        title="2 poster blev ikke slettet"
        close={{ label: 'Luk', onClose: () => record('onClose')() }}
      >
        Havets stemmer er udlånt. Det stille fyr er reserveret.
      </kit.Message>
    ),
  },
  {
    name: 'Lang tekst',
    render: (kit, record) => (
      <Box width={340}>
        <kit.Message
          intent="warning"
          title={`${LONG_WORD} ${LONG_TEXT}`}
          close={{ label: 'Luk', onClose: () => record('onClose')() }}
        >
          {LONG_TEXT}
        </kit.Message>
      </Box>
    ),
  },
];

export const toasts: Fixture[] = [
  {
    name: 'To beskeder',
    render: (kit, record) => (
      <kit.Toasts
        closeLabel="Luk"
        onClose={record('onClose')}
        items={[
          { key: 'a', intent: 'success', title: 'Udlånt', text: 'Afleveres om en måned.' },
          { key: 'b', intent: 'error', title: LONG_TEXT, text: null },
        ]}
      />
    ),
  },
  {
    name: 'Ingen',
    render: (kit, record) => <kit.Toasts closeLabel="Luk" items={[]} onClose={record('onClose')} />,
  },
];

export const progress: Fixture[] = [true, false].map((isActive) => ({
  name: isActive ? 'I gang' : 'Ikke i gang',
  render: (kit) => (
    <Box height={80}>
      <kit.Progress label="Henter" isActive={isActive} />
    </Box>
  ),
}));

export const loading: Fixture[] = [
  { name: 'Formular', render: (kit) => <kit.Loading label="Henter" shape="form" /> },
  { name: 'På linjen', render: (kit) => <kit.Loading label="Henter" shape="inline" /> },
];

/** Open from the start. The button opens it again, and gets focus back when it closes. */
function drawDialog(
  kit: UiKit,
  record: Recorder,
  {
    hasNoCross,
    ...props
  }: Pick<
    DialogProps,
    'placement' | 'title' | 'size' | 'isAlert' | 'closesOnClickOutside' | 'children'
  > & {
    hasNoCross?: boolean;
  },
  action: { label: string; intent: 'primary' | 'danger' },
) {
  return (
    <Keep initial={true}>
      {(isOpen, setIsOpen) => {
        const close = () => {
          record('onClose')();
          setIsOpen(false);
        };
        return (
          <>
            <kit.Button onClick={() => setIsOpen(true)}>Åbn dialogen</kit.Button>
            <kit.Dialog
              {...props}
              isOpen={isOpen}
              onClose={close}
              footer={
                <kit.Stack direction="row" align="end">
                  <kit.Button
                    intent={action.intent}
                    onClick={() => record('onClick')(action.label)}
                  >
                    {action.label}
                  </kit.Button>
                  <kit.Button onClick={close}>Annuller</kit.Button>
                </kit.Stack>
              }
              texts={{ close: hasNoCross ? null : 'Luk' }}
            />
          </>
        );
      }}
    </Keep>
  );
}

export const dialog: Fixture[] = [
  {
    name: 'Kræver svar',
    render: (kit, record) =>
      drawDialog(
        kit,
        record,
        {
          title: 'Slet 2 poster?',
          size: 'small',
          isAlert: true,
          children: 'Det kan ikke fortrydes.',
        },
        { label: 'Slet', intent: 'danger' },
      ),
  },
  {
    name: 'Uden kryds, kan lukkes udenfor',
    render: (kit, record) =>
      drawDialog(
        kit,
        record,
        {
          title: 'Data er ikke gemt',
          size: 'small',
          isAlert: true,
          closesOnClickOutside: true,
          hasNoCross: true,
          children: 'Vil du gemme?',
        },
        { label: 'Gem', intent: 'primary' },
      ),
  },
  {
    name: 'Stor med felter',
    render: (kit, record) =>
      drawDialog(
        kit,
        record,
        {
          title: 'Opret forfatter',
          size: 'large',
          isAlert: false,
          children: (
            <>
              <Keep initial={null as string | null}>
                {(value, setValue) => (
                  <kit.TextField
                    {...makeField('dialog-navn', 'Navn', value, setValue)}
                    description={{ text: 'Som på titelbladet.', buttonLabel: 'Om navnet' }}
                  />
                )}
              </Keep>
              {makeLookup(kit, record, { id: 'dialog-vejleder', label: 'Vejleder' })}
              <kit.DateField
                {...makeField<string>('dialog-dato', 'Født', null, record('onChange'))}
                withTime={false}
                culture="da-DK"
                texts={DATE_TEXTS}
              />
              <kit.ChoiceField
                {...makeField<number>('dialog-genre', 'Genre', null, record('onChange'))}
                options={GENRES}
              />
              <kit.CommandBar
                label="Værktøjer"
                back={null}
                commands={[
                  makeCommand(record, 'Hent', null, {
                    more: {
                      label: 'Flere måder at hente på',
                      commands: [makeCommand(record, 'Hent alt')],
                    },
                  }),
                ]}
                texts={{ overflow: 'Flere kommandoer' }}
              />
            </>
          ),
        },
        { label: 'Gem', intent: 'primary' },
      ),
  },
  {
    name: 'Langs siden',
    render: (kit, record) =>
      drawDialog(
        kit,
        record,
        {
          title: 'Nyt udlån',
          size: 'small',
          placement: 'end',
          isAlert: false,
          children: LONG_TEXT,
        },
        { label: 'Gem', intent: 'primary' },
      ),
  },
  {
    name: 'Langt indhold',
    render: (kit, record) =>
      drawDialog(
        kit,
        record,
        {
          title: LONG_TEXT,
          size: 'small',
          isAlert: false,
          children: <div style={{ height: 1600 }}>{LONG_TEXT}</div>,
        },
        { label: 'Gem', intent: 'primary' },
      ),
  },
];

export const button: Fixture[] = [
  {
    name: 'Primær',
    render: (kit, record) => (
      <kit.Button intent="primary" onClick={() => record('onClick')()}>
        Gem
      </kit.Button>
    ),
  },
  {
    name: 'Sekundær',
    render: (kit, record) => <kit.Button onClick={() => record('onClick')()}>Annuller</kit.Button>,
  },
  {
    name: 'Farlig',
    render: (kit, record) => (
      <kit.Button intent="danger" onClick={() => record('onClick')()}>
        Slet
      </kit.Button>
    ),
  },
  {
    name: 'Slået fra',
    render: (kit, record) => (
      <kit.Button disabled onClick={() => record('onClick')()}>
        Gem
      </kit.Button>
    ),
  },
  {
    name: 'I gang',
    render: (kit, record) => (
      <kit.Button busy intent="primary" onClick={() => record('onClick')()}>
        Gem
      </kit.Button>
    ),
  },
  {
    name: 'Lang tekst',
    render: (kit, record) => (
      <Box width={240}>
        <kit.Button onClick={() => record('onClick')()}>{LONG_TEXT}</kit.Button>
      </Box>
    ),
  },
];
