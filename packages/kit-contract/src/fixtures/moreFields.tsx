import type { StoredFile } from '@eavfw/core/kit';
import { controlProps } from '@eavfw/core/kit';

import type { Fixture } from '../types';
import { casesOf, fieldFixtures, GENRES } from './fields';

export const choicesField = fieldFixtures(
  'Emner',
  casesOf([0, 2], 'Vælg mindst et emne'),
  (kit, props) => <kit.ChoicesField {...props} options={GENRES} />,
);

export const timeField: Fixture[] = [
  ...fieldFixtures('Åbner', casesOf('10:30', 'Skriv et klokkeslæt'), (kit, props) => (
    <kit.TimeField {...props} withSeconds={false} />
  )),
  ...fieldFixtures('Åbner', [{ name: 'Med sekunder', value: '10:30:15' }], (kit, props) => (
    <kit.TimeField {...props} withSeconds />
  )),
];

const FILE: StoredFile = { name: 'forside.png', href: '/filer/1' };

export const fileField: Fixture[] = [
  ...casesOf(FILE, 'Vælg en fil'),
  { name: 'Ikke gemt endnu', value: { name: 'ny.png', href: null } },
].map(({ name, ...changes }) => ({
  name,
  render: (kit, record) =>
    fieldFixtures<StoredFile>('Forside', [{ name, ...changes }], (drawn, props) => (
      <drawn.FileField
        {...props}
        accept="image/*"
        onPick={record('onPick')}
        texts={{ choose: 'Vælg fil', remove: 'Fjern filen' }}
      />
    ))[0]?.render(kit, record),
}));

export const fieldFrame = fieldFixtures(
  'Stregkode',
  casesOf('5701234567890', 'Skriv en stregkode'),
  (kit, { value, onChange, ...field }) => (
    <kit.FieldFrame {...field}>
      <input
        {...controlProps(field)}
        value={value ?? ''}
        readOnly={field.readOnly}
        onChange={(event) => onChange(event.target.value || null)}
      />
    </kit.FieldFrame>
  ),
);
