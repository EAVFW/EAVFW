import { entriesOf } from './EntityModel';
import { FIELD_EXPRESSIONS, findControl, findUnknownExpressions } from './gapParts';
import type { Attributes, KnownNames, LocalGap } from './gapParts';
import type { Settings } from './types';
import { isKnownTrigger } from './wizardTriggers';
import { getInnerUi, getParts, getWidget, readProperties } from './schemaProperties';
import type { Property } from './schemaProperties';
import { isKnownProperty } from './workflowInput';
import type { WorkflowMetadata } from './workflowInput';

/** What the wizards of an entity ask for that nothing handles. */
export const findWizardGaps = (
  wizards: unknown,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] =>
  entriesOf(wizards).flatMap(([wizardKey, wizard]) => {
    const path = ['wizards', wizardKey];
    return [
      ...entriesOf(wizard.triggers)
        .filter(([, trigger]) => !isKnownTrigger(trigger))
        .map(([key]): LocalGap => ({ kind: 'wizard', path: [...path, 'triggers'], detail: key })),
      ...entriesOf(wizard.tabs).flatMap(([key, step]) =>
        findStepGaps([...path, 'tabs', key], step, attributes, known),
      ),
    ];
  });

const findStepGaps = (
  path: string[],
  step: Settings,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] => [
  ...findUnknownExpressions(path, step, ['visible', 'title'], known),
  ...findControl(path, step, known.panels),
  ...findColumnGaps(path, step.columns, attributes, known),
];

const findColumnGaps = (
  path: string[],
  columns: unknown,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] =>
  entriesOf(columns).flatMap(([columnKey, column]) =>
    entriesOf(column.sections).flatMap(([key, section]) => {
      const place = [...path, 'columns', columnKey, 'sections', key];
      return findSectionGaps(place, section, attributes, known);
    }),
  );

const findSectionGaps = (
  path: string[],
  section: Settings,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] => [
  ...findUnknownExpressions(path, section, ['visible', 'title', 'html'], known),
  ...findControl(path, section, known.panels),
  ...findColumnGaps(path, section.columns, attributes, known),
  ...findSchemaGaps(path, section, known),
  ...entriesOf(section.fields).flatMap(([key, field]): LocalGap[] => {
    const place = [...path, 'fields', key];
    if (!attributes[key]) return [{ kind: 'wizard', path: place, detail: key }];
    return [
      ...findUnknownExpressions(place, field, FIELD_EXPRESSIONS, known),
      ...findControl(place, field, known.controls),
    ];
  }),
];

function findSchemaGaps(path: string[], section: Settings, known: KnownNames): LocalGap[] {
  const { schema = {}, uiSchema } = section as WorkflowMetadata;
  return findPropertyGaps([...path, 'schema'], readProperties(schema), uiSchema, known);
}

const findPropertyGaps = (
  path: string[],
  properties: Record<string, Property>,
  uiSchema: Settings | undefined,
  known: KnownNames,
): LocalGap[] =>
  Object.entries(properties).flatMap(([key, property]): LocalGap[] => {
    const place = [...path, key];
    const ui = getInnerUi(uiSchema, key);
    const control = getWidget(ui);
    if (control) return findControl(place, { control }, known.controls);
    const parts = getParts(property);
    if (!parts) {
      return isKnownProperty(property) ? [] : [{ kind: 'wizard', path: place, detail: key }];
    }
    const innerUi = parts.isList ? getInnerUi(ui, 'items') : ui;
    return findPropertyGaps(place, parts.inner.properties ?? {}, innerUi, known);
  });
