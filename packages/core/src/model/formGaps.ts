import type { EntityDefinition } from '@eavfw/manifest';

import { omit } from '../data/objects';
import { isKnownSchema } from '../fields/schemaField';
import { entriesOf } from './EntityModel';
import type { Settings } from './types';
import { matches } from './formModel';
import { readScripts } from './formScripts';
import {
  FIELD_EXPRESSIONS,
  findCommands,
  findControl,
  findFilledInGaps,
  findSettings,
  findUnknownExpressions,
} from './gapParts';
import type { Attributes, KnownNames, LocalGap } from './gapParts';

const FIELD_OPTIONS = ['query'];

const SECTION_FEATURES = ['form', 'fields', 'schema'];

interface FormSection {
  tab: string;
  column: string;
  section: string;
  settings: Settings;
  /** From the form. */
  path: string[];
}

function getSections(tabs: unknown): FormSection[] {
  return entriesOf(tabs).flatMap(([tab, { columns }]) =>
    getColumnSections(tab, ['layout', 'tabs', tab], columns),
  );
}

const getColumnSections = (tab: string, path: string[], columns: unknown): FormSection[] =>
  entriesOf(columns).flatMap(([column, { sections }]) =>
    entriesOf(sections).flatMap(([section, settings]) => {
      const place = [...path, 'columns', column, 'sections', section];
      return [
        { tab, column, section, settings, path: place },
        ...getColumnSections(tab, place, settings.columns),
      ];
    }),
  );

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
      ...findCommands(place, tab.ribbon, known),
    ];
  });
  const inSections = sections.flatMap(({ settings, path: inForm }) => {
    const place = [...path, ...inForm];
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
    ...findUnknownExpressions(path, field, [...FIELD_EXPRESSIONS, 'default'], known),
    ...findSettings('fieldOption', path, field, FIELD_OPTIONS),
    ...(isKnownSchema(field.schema) ? [] : findSettings('fieldOption', path, field, ['schema'])),
    ...findControl(path, field, known.controls),
  ];
}

const findScriptGaps = (path: string[], form: Settings, known: KnownNames): LocalGap[] => {
  const scripts = (form.scripts ?? {}) as Settings;
  const missing = (event: 'preSave' | 'onInit', names: readonly string[]) =>
    readScripts(form, event)
      .filter((name) => !names.includes(name))
      .map((detail): LocalGap => ({ kind: 'command', path: [...path, event], detail }));
  return [
    ...missing('preSave', known.checks),
    ...missing('onInit', known.scripts),
    ...findSettings('command', path, omit(scripts, 'preSave', 'onInit'), Object.keys(scripts)),
  ];
};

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
      ...findScriptGaps([...path, 'scripts'], form, known),
      ...findCommands(path, form.ribbon, known),
      ...findFilledInGaps(path, form.ribbon, attributes, known),
      ...entriesOf(tabs).flatMap(([key, { ribbon }]) =>
        findFilledInGaps([...path, 'layout', 'tabs', key], ribbon, attributes, known),
      ),
      ...findLayoutGaps(path, tabs, sections, known),
      ...fields,
    ];
  });
}
