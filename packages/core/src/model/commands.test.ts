import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it, vi } from 'vitest';

import type { ExpressionScope } from '../expressions';
import { getTexts } from '../texts';
import { buildCommands, buildSaveCommand, sortCommands, withManifestWords } from './commands';
import type { StandardCommand } from './commands';
import { EntityModel } from './EntityModel';

const command = (key: StandardCommand['key']): StandardCommand => ({
  key,
  label: key,
  icon: null,
  isDisabled: false,
  isBusy: false,
  onRun: vi.fn(),
  more: null,
});

const scope = (values: object = {}, roles: string[] = []): ExpressionScope => ({
  values: { ...values },
  user: { name: 'Test User', roles },
  functions: {},
});

describe('buildCommands', () => {
  it('lets the manifest hide and disable the standard commands', () => {
    const ribbon = { new: { visible: false }, delete: { disabled: true } };
    const commands = buildCommands(
      [command('new'), command('save'), command('delete')],
      ribbon,
      scope(),
    );
    expect(commands.map((c) => [c.key, c.isDisabled])).toEqual([
      ['save', false],
      ['delete', true],
    ]);
  });

  it('keeps everything without settings', () => {
    expect(buildCommands([command('new')], undefined, scope())).toHaveLength(1);
  });

  it('follows expressions and roles', () => {
    const ribbon = {
      new: { visible: "@equals(formvalue('open'), true)" },
      delete: { roles: { allowed: ['Manager'] } },
    };
    const keys = (values: object, roles: string[]) =>
      buildCommands([command('new'), command('delete')], ribbon, scope(values, roles)).map(
        (c) => c.key,
      );
    expect(keys({ open: true }, ['Manager'])).toEqual(['new', 'delete']);
    expect(keys({ open: false }, ['Editor'])).toEqual([]);
  });
});

it.each([
  ['the form', true, undefined],
  ['the manifest', false, { save: { disabled: true } }],
])('disables both ways to save together, when %s says so', (_, isDisabled, ribbon) => {
  const save = buildSaveCommand(getTexts('1033', 'english').commands, {
    isDisabled,
    isBusy: false,
    onSave: vi.fn(),
    onSaveAndClose: vi.fn(),
  });
  expect(buildCommands([save], ribbon, scope())).toMatchObject([
    { isDisabled: true, more: { commands: [{ isDisabled: true }] } },
  ]);
});

it('puts commands in the order the ribbon gives them, among the standard ones', () => {
  const named = ['new', 'save', 'delete', 'last', 'first', 'second', 'word'].map((key) => ({
    name: key,
    command: { ...command('new'), key },
  }));
  const own = { name: null, command: { ...command('new'), key: 'page' } };
  const ribbon = {
    first: { data: { order: -1 } },
    second: { data: { order: 0.5 } },
    word: { data: { order: 'early' } },
  };
  const keys = sortCommands([...named, own], ribbon).map(({ key }) => key);
  expect(keys).toEqual(['first', 'new', 'second', 'save', 'delete', 'last', 'word', 'page']);
});

describe('withManifestWords', () => {
  const textsWith = (localization: object) =>
    withManifestWords(
      getTexts('1030', 'english'),
      new EntityModel({ entities: {}, localization } as unknown as ManifestDefinition, '1030'),
    );

  it('names the commands, with a capital letter', () => {
    const { commands } = textsWith({
      new: { value: 'add', locale: { '1030': { value: 'tilføj' } } },
      SaveAndClose: { value: 'done' },
    });
    expect(commands.create).toBe('Tilføj');
    expect(commands.createOf('Opgave')).toBe('Tilføj Opgave');
    expect(commands.saveAndClose).toBe('Done');
    expect(commands.delete).toBe('Delete');
  });

  it('writes the column panel and the messages as the manifest has them', () => {
    const { commands, saved, notSaved } = textsWith({
      to: { value: 'til' },
      contains: { value: 'har' },
      eq: { value: 'er' },
      'eq null': { value: 'uden værdi' },
      'ne null': { value: 'med værdi' },
      apply: { value: 'brug' },
      clear: { value: 'nulstil' },
      entitySaved: { value: 'så er den gemt' },
      entitySavedErr: { value: 'det gik ikke' },
    });
    expect(commands.sortAscending(commands.to)).toBe('A til Z');
    expect(commands.sortDescending(commands.to)).toBe('Z til A');
    expect(commands).toMatchObject({
      contains: 'har',
      equals: 'er',
      isEmpty: 'uden værdi',
      isNotEmpty: 'med værdi',
      apply: 'brug',
      clearFilter: 'nulstil',
    });
    expect([saved, notSaved]).toEqual(['så er den gemt', 'det gik ikke']);
  });

  it("keeps dialogs in the app's language unless the manifest has the word", () => {
    expect(textsWith({}).commands.save).toBe('Save');
    expect(textsWith({}).dialog).toEqual({ save: 'Gem', delete: 'Slet', discard: 'Annuller' });
    const words = {
      save: { value: 'arkivér' },
      Delete: { value: 'fjern' },
      close: { value: 'luk' },
    };
    expect(textsWith(words).dialog).toEqual({ save: 'Arkivér', delete: 'Fjern', discard: 'Luk' });
  });
});
