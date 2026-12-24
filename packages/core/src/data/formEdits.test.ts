import { describe, expect, it } from 'vitest';

import { danishModel, permission, rolePermission } from '../model/testManifest';
import {
  dropSaved,
  editField,
  editLookupDraft,
  getLookupDraft,
  NO_EDITS,
  undoEdits,
} from './formEdits';

const name = danishModel.field('Name', permission.attributes.Name);
const amount = { ...name, logicalName: 'amount', kind: 'decimal' as const };
const lookup = danishModel.field('Permission', rolePermission.attributes.Permission);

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

describe('undoEdits', () => {
  const rows = [{ id: 'r1', boatid: 'b2' }];
  const before = { changes: { name: 'A', rows, amount: 1 }, typed: { amount: '1,' } };
  const after = { changes: { name: 'A', rows: [], 'rows@deleted': ['r1'] }, typed: {} };
  const undo = { before, after, saved: null };

  it('puts back what was changed, and leaves later changes alone', () => {
    expect(undoEdits(after, undo)).toEqual(before);
    const now = { ...after, changes: { ...after.changes, name: 'B' } };
    expect(undoEdits(now, undo)).toEqual({
      ...before,
      changes: { ...before.changes, name: 'B' },
    });
  });

  it('is too late when the same has been changed again, or saved', () => {
    const again = { ...after, changes: { ...after.changes, rows: [{ boatid: 'b3' }] } };
    expect(undoEdits(again, undo)).toBeNull();
    expect(undoEdits(NO_EDITS, undo)).toBeNull();
  });

  it('makes no change of what was saved meanwhile', () => {
    const saved = { changes: { rows: structuredClone(rows) }, typed: {} };
    expect(undoEdits(after, { ...undo, saved })?.changes).toEqual({ name: 'A', amount: 1 });
  });
});

describe('dropSaved', () => {
  const isRows = (key: string) => key.startsWith('tasks');
  const saved = { changes: { name: 'A', amount: 1 }, typed: { amount: '1' } };
  const before = { name: 'O' };

  it('keeps what was changed while the save was running', () => {
    const now = { changes: { name: 'AB', amount: 1 }, typed: { amount: '1' } };
    expect(dropSaved(now, saved, before, isRows)).toEqual({ changes: { name: 'AB' }, typed: {} });
  });

  it('keeps a number that is still being typed', () => {
    const now = { changes: { name: 'A', amount: 1 }, typed: { amount: '1,' } };
    expect(dropSaved(now, saved, before, isRows)).toEqual({ changes: {}, typed: { amount: '1,' } });
  });

  it('makes a change of what was changed back', () => {
    const now = { changes: {}, typed: {} };
    expect(dropSaved(now, saved, before, isRows).changes).toEqual({ name: 'O', amount: null });
  });

  it('keeps only the rows that were not sent', () => {
    const sent = { changes: { tasks: [{ name: 'Dig' }], 'tasks@deleted': ['t1'] }, typed: {} };
    const changes = { tasks: [{ name: 'Dig' }, { name: 'Dig' }], 'tasks@deleted': ['t1', 't2'] };
    expect(dropSaved({ changes, typed: {} }, sent, {}, isRows).changes).toEqual({
      tasks: [{ name: 'Dig' }],
      'tasks@deleted': ['t2'],
    });
    expect(dropSaved(sent, structuredClone(sent), {}, isRows).changes).toEqual({});
  });

  it('keeps that all rows were taken away', () => {
    const sent = { changes: { tasks: [{ id: 't1' }] }, typed: {} };
    const now = { changes: { tasks: [], 'tasks@deleted': ['t1'] }, typed: {} };
    expect(dropSaved(now, sent, {}, isRows).changes).toEqual(now.changes);
  });

  it('takes a value that is a list for one value', () => {
    const sent = { changes: { tags: ['a'] }, typed: {} };
    const now = { changes: { tags: ['a', 'b'] }, typed: {} };
    expect(dropSaved(now, sent, {}, () => false).changes).toEqual({ tags: ['a', 'b'] });
    expect(dropSaved(NO_EDITS, sent, { tags: ['c'] }, () => false).changes).toEqual({
      tags: ['c'],
    });
  });

  it('takes back a new record in a lookup', () => {
    const drafted = editLookupDraft(NO_EDITS, lookup, { name: 'A' });
    const { changes } = dropSaved(
      NO_EDITS,
      drafted,
      { permissionid: 'p1', permission: { id: 'p1' } },
      isRows,
    );
    expect(changes).toStrictEqual({ permissionid: 'p1', permission: undefined });
  });
});
