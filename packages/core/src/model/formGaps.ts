import type { EntityDefinition } from '@eavfw/manifest';

import { isKnownSchema } from '../fields/schemaField';
import { entriesOf } from './EntityModel';
import type { Settings } from './types';
import { matches } from './formModel';
import {
  findCommands,
  findControl,
  findExpressions,
  findSettings,
  findUnknownExpressions,
} from './gapParts';
import type { Attributes, KnownNames, LocalGap } from './gapParts';

const FIELD_EXPRESSIONS = ['visible', 'readonly', 'disabled', 'required', 'label'];

const FIELD_OPTIONS = [
  'styles',
  'dependant',
  'radio_group',
  'default',
  'query',
];

const SECTION_FEATURES = ['columns', 'form', 'fields', 'schema'];

interface FormSection {
  tab: string;
  column: string;
  section: string;
  settings: Settings;
}

function getSections(tabs: unknown): FormSection[] {
  return entriesOf(tabs).flatMap(([tab, { columns }]) =>
    entriesOf(columns).flatMap(([column, { sections }]) =>
      entriesOf(sections).map(([section, settings]) => ({ tab, column, section, settings })),
    ),
  );
}

function findLayoutGaps(
  path: string[],
  tabs: unknown,
  sections: FormSection[],
  known: KnownNames,
): LocalGap[] {
  const inTabs = entriesOf(tabs).flatMap(([key, tab]) => {
    const place = [...path, 'layout', 'tabs', key];
    return [
      ...findUnknownExpressions(place, tab, ['visible', 'title'], known),
      ...findControl(place, tab, known.panels),
      ...findCommands(place, tab.ribbon, { ...known, commands: [] }),
    ];
  });
  const inSections = sections.flatMap(({ tab, column, section, settings }) => {
    const place = [...path, 'layout', 'tabs', tab, 'columns', column, 'sections', section];
    return [
      ...findUnknownExpressions(place, settings, ['visible', 'title', 'html'], known),
      ...findControl(place, settings, known.panels),
      ...findSettings('layout', place, settings, SECTION_FEATURES),
    ];
  });
  return [...inTabs, ...inSections];
}

function findFieldGaps(
  path: string[],
  field: Settings,
  sections: FormSection[],
  known: KnownNames,
): LocalGap[] {
  if (field.visible === false) return [];
  const isPlaced = sections.some((s) => matches(field, s.tab, s.column, s.section));
  return [
    ...(isPlaced ? [] : [{ kind: 'fieldPlacement', path, detail: 'not in the layout' } as const]),
    ...findUnknownExpressions(path, field, FIELD_EXPRESSIONS, known),
    ...findExpressions(path, field, ['default']),
    ...findSettings('fieldOption', path, field, FIELD_OPTIONS),
    ...(isKnownSchema(field.schema) ? [] : findSettings('fieldOption', path, field, ['schema'])),
    ...findControl(path, field, known.controls),
  ];
}

export function findFormGaps(
  entity: EntityDefinition,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] {
  return entriesOf(entity.forms).flatMap(([formKey, form]) => {
    const path = ['forms', formKey];
    const { tabs } = (form.layout ?? {}) as { tabs?: unknown };
    const sections = getSections(tabs);
    const fields = entriesOf(form.columns).flatMap(([key, field]): LocalGap[] => {
      const place = [...path, 'columns', key];
      return attributes[key]
        ? findFieldGaps(place, field, sections, known)
        : [{ kind: 'fieldPlacement', path: place, detail: 'no such attribute' }];
    });
    return [
      ...findSettings('command', path, form, ['scripts']),
      ...findCommands(path, form.ribbon, known),
      ...findLayoutGaps(path, tabs, sections, known),
      ...fields,
    ];
  });
}
