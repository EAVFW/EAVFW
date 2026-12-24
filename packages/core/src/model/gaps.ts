import type { AttributeDefinition, EntityDefinition, ManifestDefinition } from '@eavfw/manifest';

import { canBeListed, findColumnField } from './columnField';
import { entriesOf, EntityModel, getTypeInfo, isKnownFormat } from './EntityModel';
import type { Settings } from './types';
import { findFormGaps } from './formGaps';
import { findWizardGaps } from './wizardGaps';
import { findRelatedForms } from './formModel';
import {
  findCommands,
  findControl,
  findExpressions,
  findSettings,
  findUnknownExpressions,
} from './gapParts';
import { getPanelName } from './dashboards';
import type { Attributes, Gap, GapKind, KnownNames, LocalGap } from './gapParts';

export type { Gap, GapKind, KnownNames } from './gapParts';

/** Settings of a polymorphic lookup, which say nothing on a lookup of one kind. */
const LIST_BLOCKERS = ['split', 'inline'];

function findIcon(path: string[], settings: Settings, known: KnownNames): LocalGap[] {
  const icon = settings.iconName;
  if (typeof icon !== 'string' || known.icons.includes(icon)) return [];
  return [{ kind: 'icon', path, detail: icon }];
}

function findAttributeGaps(
  model: EntityModel,
  key: string,
  attribute: AttributeDefinition,
  known: KnownNames,
): LocalGap[] {
  if (attribute.isPrimaryKey || attribute.isRowVersion || attribute.metadataOnly) return [];
  const path = ['attributes', key];
  const { name, props } = getTypeInfo(attribute);
  const gaps = [
    ...findIcon(path, attribute, known),
    ...findUnknownExpressions(path, attribute, ['default'], known),
    ...entriesOf(attribute.validation).flatMap(([rule, settings]) =>
      findUnknownExpressions([...path, 'validation', rule], settings, ['isValid'], known),
    ),
  ];
  const { kind, targets, lookupEntity } = model.field(key, attribute);
  const pointsNowhere =
    (kind === 'lookup' && !lookupEntity) || (kind === 'polylookup' && targets.length === 0);
  if (kind === 'unsupported' || pointsNowhere) {
    gaps.push({ kind: 'attributeType', path, detail: name });
  }
  if (name === 'lookup') gaps.push(...findSettings('lookupOption', path, props, LIST_BLOCKERS));
  if (name === 'lookup' || name === 'polylookup') {
    const lists = entriesOf(props.forms).filter(([, form]) => form.type === 'Main');
    gaps.push(
      ...lists.flatMap(([formKey, form]) =>
        findCommands([...path, 'forms', formKey], form.ribbon, known),
      ),
    );
  } else if (!isKnownFormat(attribute)) {
    gaps.push({ kind: 'fieldOption', path, detail: 'format' });
  }
  return gaps;
}

function findViewGaps(model: EntityModel, entity: EntityDefinition, known: KnownNames): LocalGap[] {
  return entriesOf(entity.views).flatMap(([viewKey, view]) => {
    const path = ['views', viewKey];
    const columns = entriesOf(view.columns).flatMap(([key, column]) => {
      const place = [...path, 'columns', key];
      const field = findColumnField(model, entity, key);
      const isShown = field && canBeListed(field.kind);
      return [
        ...(isShown ? [] : [{ kind: 'viewColumn', path: place, detail: key } as const]),
        ...findControl(place, column, known.cells),
        ...findIcon(place, column, known),
        ...findExpressions(place, column, ['visible']),
      ];
    });
    return [
      ...findControl(path, view, known.views),
      ...findControl(path, { control: view.type }, known.views),
      ...findSettings('view', path, view, ['mobile']),
      ...findExpressions(path, view, ['filter']),
      ...findCommands(path, view.ribbon, known),
      ...columns,
    ];
  });
}

function findEntityGaps(
  model: EntityModel,
  entity: EntityDefinition,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] {
  return [
    ...findSettings('view', [], entity, ['control']),
    ...entriesOf(entity.attributes).flatMap(([key, attribute]) =>
      findAttributeGaps(model, key, attribute as AttributeDefinition, known),
    ),
    ...findFormGaps(entity, attributes, known),
    ...findViewGaps(model, entity, known),
    ...findWizardGaps(entity.wizards, attributes, known),
  ];
}

/** The only place that decides what is not supported. Pages show the gaps that concern them. */
export function findGaps(manifest: ManifestDefinition, known: KnownNames): Gap[] {
  const model = new EntityModel(manifest, '');
  return [
    ...model.entities.flatMap((entity) =>
      findEntityGaps(model, entity, model.attributes(entity), known).map((gap) => ({
        ...gap,
        entityName: entity.logicalName,
      })),
    ),
    ...entriesOf(manifest.dashboards)
      .filter(([key, dashboard]) => !known.panels.includes(getPanelName(key, dashboard)))
      .map(
        ([key]): Gap => ({
          kind: 'dashboard',
          entityName: null,
          path: ['dashboards', key],
          detail: key,
        }),
      ),
  ];
}

/** What a user could miss on the page itself. The rest is for whoever moves the app. */
const SEEN_ON_PAGE: GapKind[] = [
  'control',
  'command',
  'expression',
  'layout',
  'view',
  'viewColumn',
];

const CONTAINERS = ['columns', 'layout', 'tabs', 'sections', 'ribbon'];

const toWords = (names: string[]): string =>
  [...new Set(names)].filter((name) => !CONTAINERS.includes(name)).join(': ');

const isIn = (path: string[], gap: Gap): boolean =>
  path.every((part, index) => gap.path[index] === part);

/**
 * @param path - The form or view the page shows, e.g. `['forms', 'Main']`.
 * @param unused - The part of it the page does not use, e.g. `ribbon`.
 */
export const getPageGaps = (
  gaps: Gap[],
  entityName: string,
  path: string[],
  unused?: string,
): string[] =>
  gaps
    .filter((gap) => gap.entityName === entityName && SEEN_ON_PAGE.includes(gap.kind))
    .filter((gap) => isIn(path, gap) && (!unused || gap.path[path.length] !== unused))
    .map((gap) => toWords([...gap.path.slice(path.length), gap.detail]));

/** What is missing in the lists other entities have on a form, or the whole list. */
export const getRelatedGaps = (
  model: EntityModel,
  gaps: Gap[],
  entityName: string,
  formName: string,
): string[] =>
  findRelatedForms(model, model.get(entityName), formName).flatMap(
    ({ entity, attributeKey, formKey }) => {
      const lookup = ['attributes', attributeKey];
      const list = [...lookup, 'forms', formKey];
      return gaps
        .filter((gap) => gap.entityName === entity.logicalName && isIn(lookup, gap))
        .filter((gap) => isIn(list, gap) || LIST_BLOCKERS.includes(gap.detail))
        .map((gap) =>
          toWords([model.title(entity, true), ...gap.path.slice(list.length), gap.detail]),
        );
    },
  );

/** Attributes that a list without a view would have shown. */
export function getDefaultListGaps(model: EntityModel, entityName: string): string[] {
  const entity = model.get(entityName);
  if (Object.keys(entity.views ?? {}).length > 0) return [];
  return Object.entries(model.attributes(entity))
    .filter(([, { isPrimaryKey, isRowVersion }]) => !isPrimaryKey && !isRowVersion)
    .map(([key, attribute]) => model.field(key, attribute))
    .filter(({ kind }) => kind !== 'file' && !canBeListed(kind))
    .map(({ key }) => key);
}
