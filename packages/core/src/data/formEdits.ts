import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import { getNavigationName } from '../model/EntityModel';
import type { EntityModel } from '../model/EntityModel';
import { parseNumber } from '../model/numberText';
import type { FieldModel } from '../model/types';
import { isNumber } from '../rules/limits';
import { isObject, omit, pick } from './objects';
import { isSameValue } from './values';
import type { Values } from './values';

/** What the user has changed and not saved. */
export interface FormEdits {
  /**
   * By logical name. A record made from a lookup is kept under the lookup's navigation name. What
   * is `undefined` has been replaced by the other of the two, and is never sent.
   */
  changes: Values;
  /** Numbers as typed, so "1," is not rewritten while typing. */
  typed: Record<string, string>;
}

export const NO_EDITS: FormEdits = { changes: {}, typed: {} };

/**
 * Text that is not a number stays as text, and `checkFields` finds it. In a lookup that started with
 * a new record every choice is a change.
 */
export function editField(
  edits: FormEdits,
  initial: Values,
  field: FieldModel,
  value: unknown,
  locale: string,
): FormEdits {
  const name = field.logicalName;
  const typed = omit(edits.typed, name);
  let next = value;
  if (isNumber(field) && typeof value === 'string') {
    const parsed = parseNumber(value, locale, field.kind === 'integer');
    typed[name] = value;
    if (parsed.ok) next = parsed.value;
  }
  const draftNames = field.kind === 'lookup' ? [getNavigationName(name)] : [];
  const changes = omit(edits.changes, name, ...draftNames);
  const replacesDraft = getLookupDraft(initial, field) !== null;
  if (replacesDraft || !isSameValue(next, initial[name])) changes[name] = next;
  if (replacesDraft) changes[getNavigationName(name)] = undefined;
  return { changes, typed };
}

/**
 * Several at once, by logical name. A name the entity does not have is kept as it is, and
 * `undefined` drops it.
 */
export const editFields = (
  edits: FormEdits,
  initial: Values,
  model: EntityModel,
  entity: EntityDefinition,
  changes: Values,
): FormEdits =>
  Object.entries(changes).reduce((edited, [name, value]) => {
    const field = model.findField(entity, name);
    if (field) return editField(edited, initial, field, value, model.locale);
    const others = omit(edited.changes, name);
    return { ...edited, changes: value === undefined ? others : { ...others, [name]: value } };
  }, edits);

/** Point a lookup at a new record that is saved together with this one, instead of the chosen id. */
export function editLookupDraft(edits: FormEdits, field: FieldModel, draft: Values): FormEdits {
  const name = field.logicalName;
  const changes = { ...edits.changes, [name]: undefined, [getNavigationName(name)]: draft };
  return { ...edits, changes };
}

/** The new record a lookup points at, or null when it points at a saved one or at nothing. */
export function getLookupDraft(values: Values, field: FieldModel): Values | null {
  const record = values[getNavigationName(field.logicalName)] as IRecord | null | undefined;
  return field.kind === 'lookup' && record && !record.id ? record : null;
}

const isSame = (a: unknown, b: unknown): boolean =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

/** The rows that were not among the sent ones. A row that is there twice was sent once. */
const getUnsent = (rows: unknown[], sent: unknown[]): unknown[] =>
  sent.reduce<unknown[]>((left, row) => {
    const position = left.findIndex((other) => isSame(other, row));
    return left.filter((_, index) => index !== position);
  }, rows);

/**
 * Whether a new record in a lookup has been sent. Until the record it is on is read again nobody
 * knows its id, so changing it would make another one.
 *
 * @param stored - The values the server has, or was sent.
 */
export const isDraftSent = (draft: Values | null, stored: Values | null, isSaving: boolean) =>
  draft !== null && (isSaving || draft === stored);

export interface Undo {
  before: FormEdits;
  after: FormEdits;
  /** What a save has sent since, when it went well. */
  saved: FormEdits | null;
}

/**
 * Takes one change back and leaves the others alone. What has been saved since is no change.
 *
 * @returns Null when what it changed has been changed again, or saved.
 */
export function undoEdits(now: FormEdits, { before, after, saved }: Undo): FormEdits | null {
  const isLike = (one: Values, other: Values) => (name: string) =>
    name in one === name in other && isSame(one[name], other[name]);
  const names = Object.keys({ ...before.changes, ...after.changes }).filter(
    (name) => !isLike(before.changes, after.changes)(name),
  );
  if (!names.every(isLike(now.changes, after.changes))) return null;
  const isSaved = isLike(saved?.changes ?? {}, before.changes);
  const back = names.filter((name) => name in before.changes && !isSaved(name));
  return {
    changes: { ...omit(now.changes, ...names), ...pick(before.changes, back) },
    typed: { ...omit(now.typed, ...names), ...pick(before.typed, back) },
  };
}

/**
 * After a save: keep what the user changed while it was running. What was changed back is a change
 * from what is saved now.
 *
 * @param before - The values the saved changes were made to.
 * @param isRows - Whether a name holds rows of their own, that are sent one by one.
 */
export function dropSaved(
  now: FormEdits,
  saved: FormEdits,
  before: Values,
  isRows: (name: string) => boolean,
): FormEdits {
  const changedBack = Object.entries(saved.changes)
    .filter(([name]) => !(name in now.changes))
    .map(([name, value]) => [
      name,
      isRows(name) || isObject(value) ? undefined : (before[name] ?? null),
    ]);
  const changedOn = Object.entries(now.changes).flatMap(([name, value]) => {
    const sent = saved.changes[name];
    if (value === sent) return [];
    if (!isRows(name) || !Array.isArray(value) || !Array.isArray(sent)) return [[name, value]];
    const unsent = getUnsent(value, sent);
    const isAllSent = unsent.length === 0 && (value.length > 0 || sent.length === 0);
    return isAllSent ? [] : [[name, unsent]];
  });
  const typed = Object.entries(now.typed).filter(([name, text]) => text !== saved.typed[name]);
  return {
    changes: Object.fromEntries([...changedBack, ...changedOn]),
    typed: Object.fromEntries(typed),
  };
}
