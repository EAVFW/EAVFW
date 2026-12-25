import type { AttributeDefinition } from '@eavfw/manifest';

import { canEvaluate, isExpression } from '../expressions';
import { getControlName } from './controlName';
import { entriesOf } from './EntityModel';
import { getIconName, readManifestCommand } from './manifestCommand';
import type { Settings } from './types';

export type GapKind =
  | 'attributeType'
  | 'control'
  | 'expression'
  | 'fieldOption'
  | 'fieldPlacement'
  | 'icon'
  | 'lookupOption'
  | 'layout'
  | 'command'
  | 'view'
  | 'viewColumn'
  | 'wizard'
  | 'dashboard';

/** Something in the manifest the core does not handle yet. */
export interface Gap {
  kind: GapKind;
  /** Null when it belongs to the app as a whole. */
  entityName: string | null;
  /** Where in the entity, from the outside in, e.g. `['forms', 'Main', 'columns', 'Name']`. */
  path: string[];
  /** What was found there, e.g. the name of the control. */
  detail: string;
}

/** What the app and the kit can already draw. */
export interface KnownNames {
  /** Of fields. */
  controls: readonly string[];
  /** Of columns in a view. */
  cells: readonly string[];
  /** Of tabs, sections, steps and dashboards. */
  panels: readonly string[];
  views: readonly string[];
  commands: readonly string[];
  /** Under `scripts.preSave` of a form. */
  checks: readonly string[];
  /** Under `scripts.onInit` of a form. */
  scripts: readonly string[];
  /** In expressions, besides those the core has. */
  functions: readonly string[];
  icons: readonly string[];
}

/** A gap without its entity, which is the same for everything found in it. */
export type LocalGap = Omit<Gap, 'entityName'>;

/** Settings of a field the core works out. */
export const FIELD_EXPRESSIONS = ['visible', 'readonly', 'disabled', 'required', 'label'];

/** Those of the base entity included. */
export type Attributes = Record<string, AttributeDefinition | undefined>;

/** A gap for each of the named settings that is filled in. */
export const findSettings = (
  kind: GapKind,
  path: string[],
  settings: Settings,
  names: string[],
): LocalGap[] =>
  names
    .filter((name) => settings[name] !== undefined && settings[name] !== false)
    .map((detail) => ({ kind, path, detail }));

/** For settings the core does not work out. */
export const findExpressions = (path: string[], settings: Settings, names: string[]): LocalGap[] =>
  names
    .filter((name) => isExpression(settings[name]))
    .map((detail) => ({ kind: 'expression', path, detail }));

/** For settings the core works out: only those with a function nobody has, or with a mistake. */
export const findUnknownExpressions = (
  path: string[],
  settings: Settings,
  names: string[],
  known: KnownNames,
): LocalGap[] =>
  findExpressions(path, settings, names).filter(
    ({ detail }) => !canEvaluate(String(settings[detail]), known.functions),
  );

export function findControl(
  path: string[],
  settings: Settings,
  known: readonly string[],
): LocalGap[] {
  const name = getControlName(settings);
  return !name || known.includes(name) ? [] : [{ kind: 'control', path, detail: name }];
}

export function findIcon(path: string[], icon: unknown, known: KnownNames): LocalGap[] {
  if (typeof icon !== 'string' || known.icons.includes(icon)) return [];
  return [{ kind: 'icon', path, detail: icon }];
}

const STANDARD_COMMANDS = ['new', 'save', 'delete'];

export const findCommands = (path: string[], ribbon: unknown, known: KnownNames): LocalGap[] =>
  entriesOf(ribbon).flatMap(([key, command]): LocalGap[] => {
    const place = [...path, 'ribbon', key];
    const hasCode = STANDARD_COMMANDS.includes(key) || known.commands.includes(key);
    if (!hasCode && !readManifestCommand(command)) {
      return [{ kind: 'command', path: place, detail: key }];
    }
    return [
      ...findUnknownExpressions(place, command, ['visible', 'disabled', 'visibleOnCard'], known),
      ...(hasCode ? [] : findIcon(place, getIconName(command), known)),
    ];
  });

/** What the commands of a form fill in, and the entity does not have. */
export function findFilledInGaps(
  path: string[],
  ribbon: unknown,
  attributes: Attributes,
  known: KnownNames,
): LocalGap[] {
  const names = Object.values(attributes).map((attribute) => attribute?.logicalName);
  return entriesOf(ribbon).flatMap(([key, settings]): LocalGap[] => {
    const command = known.commands.includes(key) ? null : readManifestCommand(settings);
    if (command?.kind !== 'actions') return [];
    return command.actions
      .flatMap(({ data }) => Object.keys(data))
      .filter((name) => !names.includes(name))
      .map((detail) => ({ kind: 'command', path: [...path, 'ribbon', key], detail }));
  });
}
