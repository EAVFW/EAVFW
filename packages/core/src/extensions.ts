import type { ComponentType, PropsWithChildren } from 'react';
import type { FormDefinition, IRecord } from '@eavfw/manifest';

import type { RecordListState } from './data/useRecordList';
import type { Values } from './data/values';
import type { ExpressionFunctions } from './expressions';
import type { CurrentRecord } from './hooks/useCurrentRecord';
import type { FieldProps, IconDrawing, UiKit } from './kit';
import { BUILT_IN_CONTROLS } from './model/builtInControls';
import type { KnownNames } from './model/gapParts';
import type { ListQuery } from './model/listModel';
import type { FieldModel, ListColumnModel, Settings } from './model/types';

/** A field with a control of its own. Spread the props on a kit part, or draw your own. */
export interface CustomControlProps extends FieldProps<unknown> {
  field: FieldModel;
  /** All values of the form, by logical name. */
  values: Values;
}

/** Controls named in the manifest, by name. */
export type ControlRegistry = Record<string, ComponentType<CustomControlProps>>;

export interface CellProps {
  value: unknown;
  /** What the list would have shown. */
  text: string;
  record: IRecord;
  column: ListColumnModel;
}

/** Something the app draws where the manifest has room for more than a field. */
export interface PanelProps {
  /** As in the manifest. */
  name: string;
  place: 'tab' | 'section' | 'step' | 'dashboard';
  /** The entry in the manifest, for settings of your own. */
  settings: Settings;
  /** Null on a dashboard. */
  entityName: string | null;
}

/**
 * Draws the records of a list in its own way. Search and commands stay as they are, and so do the
 * pages when it is the view's `control`. One named in `type` takes the whole place of the list.
 */
export interface ListViewProps {
  list: RecordListState;
  /** The view in the manifest. */
  settings: Settings;
}

/** Calls `useCommand`. What it returns, e.g. a dialog, is drawn on the page. */
export interface RegisteredCommandProps {
  /** Key in the manifest's `ribbon`. */
  name: string;
  /** What the manifest says about it there. */
  settings: Settings;
}

/** Runs before a save. A text stops it and is shown. */
export type SaveCheck = (
  values: Values,
  entityName: string,
) => string | null | Promise<string | null>;

/** Runs once when a form with this script opens. */
export type FormScript = (record: CurrentRecord) => void;

/** Changes the definition of a form before it is shown, e.g. from the values. Must not keep state. */
export type RefineForm = (
  form: FormDefinition,
  context: { entityName: string; formName: string; values: Values },
) => FormDefinition;

/** Changes what the server is asked for, both the rows of a list and their number. Must not keep state. */
export type RefineListQuery = (
  query: ListQuery,
  context: { entityName: string; viewName: string | null },
) => ListQuery;

/**
 * Everything an app adds, by the name the manifest uses. A plain object, given once.
 *
 * @example
 * ```tsx
 * const extensions: Extensions = {
 *   controls: { Rating },
 *   commands: { approve: ApproveCommand },
 *   functions: { isWeekend: () => [0, 6].includes(new Date().getDay()) },
 * };
 * <EavProvider extensions={extensions} ... />
 * ```
 *
 * A component may be `lazy(() => import('./HeavyEditor'))`. It is then loaded when it is shown.
 */
export interface Extensions {
  /** `control` on a field. */
  controls?: ControlRegistry;
  /** `control` on a column of a view. */
  cells?: Record<string, ComponentType<CellProps>>;
  /** `control` on a tab, a section, a step of a wizard, or a dashboard. */
  panels?: Record<string, ComponentType<PanelProps>>;
  /** `control` or `type` on a view. */
  views?: Record<string, ComponentType<ListViewProps>>;
  /** A key in a `ribbon`. */
  commands?: Record<string, ComponentType<RegisteredCommandProps>>;
  /** `scripts.preSave` on a form. */
  checks?: Record<string, SaveCheck>;
  /** `scripts.onInit` on a form. */
  scripts?: Record<string, FormScript>;
  /** `iconName` anywhere, and `icon` of a command. Wins over the kit's for the same name. */
  icons?: Record<string, IconDrawing>;
  /** Around the page, by the name of the layout. */
  layouts?: Record<string, ComponentType<PropsWithChildren>>;
  /** `@name()` in an expression. */
  functions?: ExpressionFunctions;
  refineForm?: RefineForm;
  refineListQuery?: RefineListQuery;
}

/** Puts several together, e.g. a package's and the app's own. For the same name the last one wins. */
export function mergeExtensions(...all: Extensions[]): Extensions {
  const join = <K extends Exclude<keyof Extensions, 'refineForm' | 'refineListQuery'>>(
    part: K,
  ): Extensions[K] => Object.assign({}, ...all.map((extensions) => extensions[part]));
  return {
    controls: join('controls'),
    cells: join('cells'),
    panels: join('panels'),
    views: join('views'),
    commands: join('commands'),
    checks: join('checks'),
    scripts: join('scripts'),
    icons: join('icons'),
    layouts: join('layouts'),
    functions: join('functions'),
    refineForm: refineInTurn(all.flatMap(({ refineForm }) => refineForm ?? [])),
    refineListQuery: refineInTurn(all.flatMap(({ refineListQuery }) => refineListQuery ?? [])),
  };
}

type Refine<T, C> = (definition: T, context: C) => T;

const refineInTurn = <T, C>(steps: Array<Refine<T, C>>): Refine<T, C> | undefined =>
  steps.length > 0
    ? (definition, context) => steps.reduce((refined, step) => step(refined, context), definition)
    : undefined;

/** The names the app and the kit can handle. The only source for `findGaps`. */
export function knownNames(extensions: Extensions, kit: Pick<UiKit, 'iconNames'>): KnownNames {
  const { controls, cells, panels, views, commands, checks, scripts, functions, icons } =
    extensions;
  const namesOf = (part: object | undefined) => Object.keys(part ?? {});
  return {
    controls: [...BUILT_IN_CONTROLS, ...namesOf(controls)],
    cells: namesOf(cells),
    panels: namesOf(panels),
    views: namesOf(views),
    commands: namesOf(commands),
    checks: namesOf(checks),
    scripts: namesOf(scripts),
    functions: namesOf(functions),
    icons: [...kit.iconNames, ...namesOf(icons)],
  };
}
