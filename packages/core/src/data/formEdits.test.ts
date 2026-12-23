import { describe, expect, it } from 'vitest';

import { danishModel, permission, rolePermission } from '../model/testManifest';
import { getTexts } from '../texts';
import {
  checkFields,
  dropSaved,
  editField,
  editLookupDraft,
  getLookupDraft,
  NO_EDITS,
  toNewRecord,
} from './formEdits';

const name = danishModel.field('Name', permission.attributes.Name);
const amount = { ...name, logicalName: 'amount', kind: 'decimal' as const };
const lookup = danishModel.field('Permission', rolePermission.attributes.Permission);
const texts = getTexts('1030', 'app');

describe('editField', () => {
  it('forgets a change back to what was there', () => {
    const changed = editField(NO_EDITS, { name: 'A' }, name, 'B', '1030');
    expect(changed.changes).toEqual({ name: 'B' });
    expect(editField(changed, { name: 'A' }, name, 'A', '1030').changes).toEqual({});
    expect(editField(NO_EDITS, {}, name, null, '1030').changes).toEqual({});
  });

  it('keeps a number as typed next to its value', () => {
    const typing = editField(NO_EDITS, {}, amount, '1,', '1030');
    expect(typing).toEqual({ changes: { amount: 1 }, typed: { amount: '1,' } });
    expect(editField(typing, {}, amount, '1,x', '1030').changes).toEqual({ amount: '1,x' });
  });
});

describe('a new record in a lookup', () => {
  const edits = editLookupDraft(NO_EDITS, lookup, { name: 'A' });

  it('takes the place of the chosen id', () => {
    const values = { permissionid: 'old', ...edits.changes };
    expect(getLookupDraft(values, lookup)).toEqual({ name: 'A' });
    expect(toNewRecord([lookup], values)).toEqual({ permission: { name: 'A' } });
  });

  it('goes away when a saved record is chosen', () => {
    expect(editField(edits, {}, lookup, 'p1', '1030').changes).toEqual({ permissionid: 'p1' });
  });

  it('is not the same as the loaded record behind the id', () => {
    expect(getLookupDraft({ permission: { id: 'p1', name: 'A' } }, lookup)).toBeNull();
  });
});

describe('checkFields', () => {
  const required = { ...name, required: true };
  const check = (field: typeof name, values: Record<string, unknown>) =>
    checkFields([field], values, texts, '1030');

  it('wants required fields and real numbers', () => {
    expect(check(required, {})).toEqual({ name: [texts.required] });
    expect(check(required, { name: 'A' })).toEqual({});
    expect(check(amount, { amount: 'x' })).toEqual({ amount: [texts.notANumber] });
    expect(check(lookup, { permission: { name: 'A' } })).toEqual({});
  });

  it('leaves alone what the user cannot fill in', () => {
    expect(check({ ...required, readOnly: true }, {})).toEqual({});
    expect(check({ ...required, kind: 'boolean' }, {})).toEqual({});
    expect(check({ ...required, logicalName: 'ownerid' }, {})).toEqual({});
  });
});

it('keeps what was changed while the save was running', () => {
  const saved = { changes: { name: 'A', amount: 1 }, typed: { amount: '1' } };
  const now = { changes: { name: 'AB', amount: 1 }, typed: { amount: '1' } };
  expect(dropSaved(now, saved)).toEqual({ changes: { name: 'AB' }, typed: {} });
});
