import type { AttributeDefinition } from '@eavfw/manifest';

import { canEvaluate, isExpression } from '../expressions';
import { entriesOf } from './EntityModel';
import { readManifestCommand } from './manifestCommand';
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

/** The manifest writes a control as a name, or as an object with the name in `type`. */
export function getControlName(settings: Settings): string | null {
  const { control } = settings;
  const name = typeof control === 'object' ? (control as { type?: unknown } | null)?.type : control;
  return typeof name === 'string' && name ? name : null;
}

export function findControl(
  path: string[],
  settings: Settings,
  known: readonly string[],
): LocalGap[] {
  const name = getControlName(settings);
  return !name || known.includes(name) ? [] : [{ kind: 'control', path, detail: name }];
}

const STANDARD_COMMANDS = ['new', 'save', 'delete'];

export const findCommands = (path: string[], ribbon: unknown, known: KnownNames): LocalGap[] =>
  entriesOf(ribbon).flatMap(([key, command]): LocalGap[] => {
    const place = [...path, 'ribbon', key];
    const isKnown =
      STANDARD_COMMANDS.includes(key) ||
      known.commands.includes(key) ||
      readManifestCommand(command) !== null;
    if (!isKnown) return [{ kind: 'command', path: place, detail: key }];
    return findUnknownExpressions(place, command, ['visible', 'disabled', 'visibleOnCard'], known);
  });
