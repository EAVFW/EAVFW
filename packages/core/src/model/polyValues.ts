import type { IRecord } from '@eavfw/manifest';

import { isObject } from '../data/objects';
import type { Values } from '../data/values';
import { getNavigationName } from './EntityModel';
import { getPolyStorage } from './polyLookup';
import { readPath, readRecord } from './readPath';
import type { FieldModel } from './types';

export interface PolyValue {
  /** Undefined when nothing says of which kind the record is. */
  target: FieldModel | undefined;
  id: string | null;
  record: IRecord | undefined;
  /** A new record that is saved together with this one. */
  draft: Values | null;
  /** The new record, or the new row that points at the chosen one. */
  unsaved: Values | null;
}

const NOTHING: PolyValue = {
  target: undefined,
  id: null,
  record: undefined,
  draft: null,
  unsaved: null,
};

/** `visitcustomerreferences/0/customerid` is a row in `visitcustomerreferences`. */
const getRowsName = ({ logicalName }: FieldModel): string => logicalName.split('/')[0];
const getLastName = ({ logicalName }: FieldModel): string => logicalName.split('/').pop() ?? '';

const findNewRow = (values: Values, target: FieldModel): Values | null => {
  const rows = values[getRowsName(target)];
  return Array.isArray(rows) && isObject(rows[0]) && !rows[0].id ? rows[0] : null;
};

/** What a polymorphic lookup points at, in the values of a form. */
export function readPolyLookup(field: FieldModel, values: Values): PolyValue {
  const own = values[field.logicalName];
  if (typeof own === 'string' && own.includes(':')) {
    const [kind, id] = own.split(':');
    const target = field.targets.find(({ lookupEntity }) => lookupEntity === kind);
    return { ...NOTHING, target, id };
  }
  const between = readRecord(values, getNavigationName(field.logicalName));
  const isBetween = getPolyStorage(field.attribute) === 'between';
  if (isBetween && own && between?.id !== own) return { ...NOTHING, id: String(own) };
  for (const target of field.targets) {
    const id = readPath(values, target.logicalName);
    const record = readRecord(values, getNavigationName(target.logicalName));
    if (id) {
      return { ...NOTHING, target, id: String(id), record, unsaved: findNewRow(values, target) };
    }
    if (record && !record.id) return { ...NOTHING, target, draft: record, unsaved: record };
  }
  return NOTHING;
}

/** The rows of a table for one kind of record, changed to hold only what is chosen. */
function changeRows(values: Values, target: FieldModel, row: Values | null): Values {
  const name = getRowsName(target);
  const rows = (values[name] as Array<IRecord & Values> | undefined) ?? [];
  const ids = rows.flatMap(({ id }) => id ?? []);
  if (row) {
    const [{ id, $type } = {} as Values] = rows;
    return { [name]: [{ ...row, ...(id ? { id } : {}), ...($type ? { $type } : {}) }] };
  }
  if (rows.length === 0) return {};
  return { [name]: [], ...(ids.length > 0 && { [`${name}@deleted`]: ids }) };
}

/** Empties the lookups to the other kinds, so the record points at one thing. */
const clearLookups = (values: Values, targets: FieldModel[]): Values =>
  Object.fromEntries(
    targets.flatMap(({ logicalName }) => {
      const name = getNavigationName(logicalName);
      const hasDraft = !!values[name] && !readRecord(values, name)?.id;
      return [
        ...(values[logicalName] ? [[logicalName, null]] : []),
        ...(hasDraft ? [[name, undefined]] : []),
      ];
    }),
  );

const dropOwn = (field: FieldModel, values: Values): Values =>
  values[field.logicalName] ? { [field.logicalName]: undefined } : {};

/** What to change on the record to point it at another one. */
export function choosePolyRecord(
  field: FieldModel,
  values: Values,
  target: FieldModel,
  id: string | null,
): Values {
  const others = field.targets.filter((other) => other !== target);
  switch (getPolyStorage(field.attribute)) {
    case 'inline':
      return { ...clearLookups(values, field.targets), [target.logicalName]: id };
    case 'between': {
      // The server finds or makes the record between them from the id.
      const name = getNavigationName(field.logicalName);
      const isDraft = !!values[name] && !readRecord(values, name)?.id;
      return { [field.logicalName]: id, ...(isDraft && { [name]: undefined }) };
    }
    case 'split': {
      const row = id ? { $type: target.lookupEntity, [getLastName(target)]: id } : null;
      return {
        ...dropOwn(field, values),
        ...Object.assign({}, ...others.map((other) => changeRows(values, other, null))),
        ...changeRows(values, target, row),
      };
    }
  }
}

/** What to change on the record to save a new one together with it, and point at that. */
export function choosePolyDraft(
  field: FieldModel,
  values: Values,
  target: FieldModel,
  draft: Values,
): Values {
  const others = field.targets.filter((other) => other !== target);
  const name = getNavigationName(target.logicalName);
  switch (getPolyStorage(field.attribute)) {
    case 'inline':
      return { ...clearLookups(values, others), [target.logicalName]: undefined, [name]: draft };
    case 'between': {
      const [way, last] = name.split('/');
      return { [field.logicalName]: undefined, [way]: { [last]: draft } };
    }
    case 'split':
      return {
        ...dropOwn(field, values),
        ...Object.assign({}, ...others.map((other) => changeRows(values, other, null))),
        ...changeRows(values, target, { [name.split('/').pop() ?? '']: draft }),
      };
  }
}
