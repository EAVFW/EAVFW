import type { ReactNode } from 'react';
import type { FieldProps, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { makeLookup } from './lookup';
import { Box, Keep, LONG_TEXT, LONG_WORD, makeField } from './shared';

type Case<T> = { name: string } & Partial<FieldProps<T>>;

/** What every field must be able to show. */
export const casesOf = <T,>(value: T, error: string): Array<Case<T>> => [
  { name: 'Udfyldt', value },
  { name: 'Tom' },
  { name: 'Tom med fejl', required: true, errors: [error] },
  { name: 'Udfyldt med to fejl', value, errors: [error, 'Kontakt biblioteket'] },
  { name: 'Skrivebeskyttet', value, readOnly: true },
  { name: 'Skrivebeskyttet og tom', readOnly: true, placeholder: 'Beregnes ved gem' },
  { name: 'Skjult etiket', value, isLabelHidden: true },
  { name: 'Med hjælp', description: { text: 'Se bagsiden af bogen.', buttonLabel: 'Om feltet' } },
  { name: 'Med advarsel', value, warnings: ['Kontrollér lige denne'] },
  { name: 'Med link', value, link: { href: '/hjem', label: 'Åbn stedet' } },
  {
    name: 'Med egen højde',
    value,
    css: { height: 200 },
    bodyCss: { height: '100%' },
  },
  {
    name: 'Lange tekster',
    label: `${LONG_WORD} ${LONG_TEXT}`,
    required: true,
    errors: [LONG_TEXT],
    description: { text: LONG_TEXT, buttonLabel: 'Om feltet' },
  },
];

export function fieldFixtures<T>(
  label: string,
  cases: Array<Case<T>>,
  draw: (kit: UiKit, props: FieldProps<T>) => ReactNode,
): Fixture[] {
  return cases.map(({ name, value = null, ...changes }) => ({
    name,
    render: (kit: UiKit, record: Recorder) => (
      <Box width={340}>
        <Keep<T | null> initial={value}>
          {(current, setCurrent) =>
            draw(kit, {
              ...makeField(FIELD_ID, label, current, (next) => {
                record('onChange')(next);
                setCurrent(next);
              }),
              onFocusChange: record('onFocusChange'),
              ...changes,
            })
          }
        </Keep>
      </Box>
    ),
  }));
}

const FIELD_ID = 'felt';

export const textField = fieldFixtures(
  'Titel',
  [...casesOf('Havets stemmer', 'Udfyld titlen'), { name: 'Lang værdi', value: LONG_TEXT }],
  (kit, props) => <kit.TextField {...props} />,
).concat(
  fieldFixtures('Mail', [{ name: 'Mail', value: 'laan@bibliotek.test' }], (kit, props) => (
    <kit.TextField {...props} format="email" />
  )),
);

export const multilineField = fieldFixtures(
  'Beskrivelse',
  [...casesOf('Første linje.\nAnden linje.', 'Udfyld beskrivelsen')],
  (kit, props) => <kit.MultilineField {...props} rows={4} />,
).concat(
  fieldFixtures('Regel', [{ name: 'Kode', value: 'if (a) return b;' }], (kit, props) => (
    <kit.MultilineField {...props} rows={4} isCode />
  )),
);

export const numberField = [
  ...fieldFixtures('Vægt', casesOf('1,5', 'Skriv et tal'), (kit, props) => (
    <kit.NumberField {...props} integer={false} />
  )),
  ...fieldFixtures('Sider', [{ name: 'Heltal', value: '240' }], (kit, props) => (
    <kit.NumberField {...props} integer />
  )),
  ...fieldFixtures('Andel', [{ name: 'Med enhed', value: '25' }], (kit, props) => (
    <kit.NumberField {...props} integer suffix="%" />
  )),
];

export const booleanField = fieldFixtures(
  'Udlånt',
  [...casesOf(true, 'Skal være slået til'), { name: 'Slået fra', value: false }],
  (kit, props) => <kit.BooleanField {...props} />,
);

export const GENRES = ['Roman', 'Digte', 'Fagbog'].map((label, value) => ({ value, label }));

export const choiceField = [
  ...fieldFixtures('Genre', casesOf(1, 'Vælg en genre'), (kit, props) => (
    <kit.ChoiceField {...props} placeholder={props.placeholder ?? 'Vælg'} options={GENRES} />
  )),
  ...fieldFixtures('Genre', [{ name: 'Udfyldt uden pladsholder', value: 1 }], (kit, props) => (
    <kit.ChoiceField {...props} options={GENRES} />
  )),
];

export const DATE_TEXTS = {
  openCalendar: 'Åbn kalender',
  closeCalendar: 'Luk kalender',
  today: 'Gå til i dag',
  previousMonth: 'Forrige måned',
  nextMonth: 'Næste måned',
  previousYear: 'Forrige år',
  nextYear: 'Næste år',
};

export const dateField = [
  ...fieldFixtures('Udgivet', casesOf('2024-03-15', 'Vælg en dato'), (kit, props) => (
    <kit.DateField {...props} withTime={false} culture="da-DK" texts={DATE_TEXTS} />
  )),
  ...fieldFixtures(
    'Afleveret',
    [
      { name: 'Dato og tid', value: '2024-03-15T10:30:00.000Z' },
      { name: 'Dato og tid, tom' },
      { name: 'Dato og tid, skrivebeskyttet', value: '2024-03-15T10:30:00.000Z', readOnly: true },
      {
        name: 'Dato og tid, skrivebeskyttet og tom',
        readOnly: true,
        placeholder: 'Beregnes ved gem',
      },
    ],
    (kit, props) => <kit.DateField {...props} withTime culture="da-DK" texts={DATE_TEXTS} />,
  ),
];

const lookupCases = [
  ...casesOf('1', 'Vælg en forfatter'),
  { name: 'Åben', isOpen: true, value: '2' },
  { name: 'Åben og henter', isOpen: true, isLoading: true, options: [] },
  { name: 'Åben, ingen fundet', isOpen: true, options: [] },
  { name: 'Uden opret', isOpen: true, onCreate: null },
  { name: 'Ny post, der ikke er gemt', value: 'ny', selectedLabel: 'Erik Juhl' },
];

export const lookupField: Fixture[] = lookupCases.map(({ name, ...props }) => ({
  name,
  render: (kit, record) => (
    <Box width={340}>{makeLookup(kit, record, { id: FIELD_ID, label: 'Forfatter', ...props })}</Box>
  ),
}));
