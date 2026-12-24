import { entriesOf } from './EntityModel';
import { findControl, findSettings, findUnknownExpressions } from './gapParts';
import type { Attributes, KnownNames, LocalGap } from './gapParts';
import type { Settings } from './types';
import { isKnownTrigger } from './wizardTriggers';

const STEP_FEATURES = ['onTransitionIn', 'onTransitionOut'];
const SECTION_FEATURES = ['columns', 'form', 'schema'];
const FIELD_EXPRESSIONS = ['visible', 'readonly', 'disabled', 'required', 'label'];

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
  ...findSettings('wizard', path, step, STEP_FEATURES),
  ...entriesOf(step.actions).flatMap(([key, action]) =>
    findSettings('wizard', [...path, 'actions', key], action, ['workflow']),
  ),
  ...entriesOf(step.columns).flatMap(([columnKey, column]) =>
    entriesOf(column.sections).flatMap(([key, section]) => {
      const place = [...path, 'columns', columnKey, 'sections', key];
      return findSectionGaps(place, section, attributes, known);
    }),
  ),
];

const findSectionGaps = (
  path: string[],
  section: Settings,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] => [
  ...findUnknownExpressions(path, section, ['visible', 'title', 'html'], known),
  ...findControl(path, section, known.panels),
  ...findSettings('wizard', path, section, SECTION_FEATURES),
  ...entriesOf(section.fields).flatMap(([key, field]): LocalGap[] => {
    const place = [...path, 'fields', key];
    if (!attributes[key]) return [{ kind: 'wizard', path: place, detail: key }];
    return [
      ...findUnknownExpressions(place, field, FIELD_EXPRESSIONS, known),
      ...findControl(place, field, known.controls),
    ];
  }),
];
