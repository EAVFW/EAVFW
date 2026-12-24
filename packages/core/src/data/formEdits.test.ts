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
    expect(JSON.parse(JSON.stringify(values))).toEqual({ permission: { name: 'A' } });
  });

  it('goes away when a saved record is chosen', () => {
    expect(editField(edits, {}, lookup, 'p1', '1030').changes).toEqual({ permissionid: 'p1' });
  });

  it.each(['p1', null])('goes away for %s, also when the form started with it', (chosen) => {
    const initial = { permission: { name: 'A' } };
    const { changes } = editField(NO_EDITS, initial, lookup, chosen, '1030');
    const values = { ...initial, ...changes };
    expect(getLookupDraft(values, lookup)).toBeNull();
    expect(JSON.parse(JSON.stringify(values))).toEqual({ permissionid: chosen });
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

describe('dropSaved', () => {
  const saved = { changes: { name: 'A', amount: 1 }, typed: { amount: '1' } };
  const before = { name: 'O' };

  it('keeps what was changed while the save was running', () => {
    const now = { changes: { name: 'AB', amount: 1 }, typed: { amount: '1' } };
    expect(dropSaved(now, saved, before)).toEqual({ changes: { name: 'AB' }, typed: {} });
  });

  it('keeps a number that is still being typed', () => {
    const now = { changes: { name: 'A', amount: 1 }, typed: { amount: '1,' } };
    expect(dropSaved(now, saved, before)).toEqual({ changes: {}, typed: { amount: '1,' } });
  });

  it('makes a change of what was changed back', () => {
    const now = { changes: {}, typed: {} };
    expect(dropSaved(now, saved, before).changes).toEqual({ name: 'O', amount: null });
  });

  it('takes back a new record in a lookup', () => {
    const drafted = editLookupDraft(NO_EDITS, lookup, { name: 'A' });
    const { changes } = dropSaved(NO_EDITS, drafted, {
      permissionid: 'p1',
      permission: { id: 'p1' },
    });
    expect(changes).toStrictEqual({ permissionid: 'p1', permission: undefined });
  });
});
