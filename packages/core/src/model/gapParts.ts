import type { AttributeDefinition } from '@eavfw/manifest';

import { entriesOf } from './EntityModel';
import type { Settings } from './EntityModel';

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
  controls: readonly string[];
  icons: readonly string[];
}

/** A gap without its entity, which is the same for everything found in it. */
export type LocalGap = Omit<Gap, 'entityName'>;

/** Those of the base entity included. */
export type Attributes = Record<string, AttributeDefinition | undefined>;

export const isExpression = (value: unknown): boolean =>
  typeof value === 'string' && value.includes('@');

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

export const findExpressions = (path: string[], settings: Settings, names: string[]): LocalGap[] =>
  names
    .filter((name) => isExpression(settings[name]))
    .map((detail) => ({ kind: 'expression', path, detail }));

export function findControl(path: string[], settings: Settings, known: KnownNames): LocalGap[] {
  const { control } = settings;
  if (!control) return [];
  const name = String(typeof control === 'object' ? (control as Settings).type : control);
  return known.controls.includes(name) ? [] : [{ kind: 'control', path, detail: name }];
}

const STANDARD_COMMANDS = ['new', 'save', 'delete'];

export const findCommands = (path: string[], ribbon: unknown): LocalGap[] =>
  entriesOf(ribbon).flatMap(([key, command]): LocalGap[] => {
    const place = [...path, 'ribbon', key];
    if (!STANDARD_COMMANDS.includes(key)) return [{ kind: 'command', path: place, detail: key }];
    return [
      ...findExpressions(place, command, ['visible', 'disabled']),
      ...findSettings('command', place, command, ['roles', 'supportQuickCreate']),
    ];
  });
