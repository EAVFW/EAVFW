import { resolveFlag } from '../expressions';
import type { ExpressionScope } from '../expressions';
import { entriesOf } from './EntityModel';
import type { ListColumnModel } from './types';

export interface CardColumns {
  title: ListColumnModel | null;
  subtitle: ListColumnModel | null;
  lines: ListColumnModel[];
}

/** Where on a card each column goes: `useAsCardTitle` and `useAsCardSubtitle` of the view. */
export function getCardColumns(columns: ListColumnModel[]): CardColumns {
  const find = (setting: string) => columns.find(({ field }) => field.settings[setting] === true);
  const title =
    find('useAsCardTitle') ?? columns.find((column) => column.isPrimary) ?? columns[0] ?? null;
  const subtitle = find('useAsCardSubtitle') ?? null;
  return {
    title,
    subtitle,
    lines: columns.filter((column) => column !== title && column !== subtitle),
  };
}

/** The commands of a view's ribbon that are also on its cards: all but `visibleOnCard: false`. */
export const getCardRibbon = (ribbon: unknown, scope: ExpressionScope): unknown =>
  Object.fromEntries(
    entriesOf(ribbon).filter(([, { visibleOnCard }]) => resolveFlag(visibleOnCard, scope, true)),
  );
