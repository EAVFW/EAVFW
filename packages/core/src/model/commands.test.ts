import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it, vi } from 'vitest';

import { getTexts } from '../texts';
import { buildCommands, buildSaveCommand, withManifestWords } from './commands';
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

describe('buildCommands', () => {
  it('lets the manifest hide and disable the standard commands', () => {
    const ribbon = { new: { visible: false }, delete: { disabled: true } };
    const commands = buildCommands([command('new'), command('save'), command('delete')], ribbon);
    expect(commands.map((c) => [c.key, c.isDisabled])).toEqual([
      ['save', false],
      ['delete', true],
    ]);
  });

  it('keeps everything without settings', () => {
    expect(buildCommands([command('new')], undefined)).toHaveLength(1);
  });
});

it('disables both ways to save together', () => {
  const save = buildSaveCommand(getTexts('1033', 'english').commands, {
    isDisabled: true,
    isBusy: false,
    onSave: vi.fn(),
    onSaveAndClose: vi.fn(),
  });
  expect(save).toMatchObject({ isDisabled: true, more: { commands: [{ isDisabled: true }] } });
});

it('takes words for the commands from the manifest', () => {
  const localization = {
    new: { value: 'add', locale: { '1030': { value: 'tilføj' } } },
    SaveAndClose: { value: 'done' },
  };
  const manifest = { entities: {}, localization } as unknown as ManifestDefinition;
  const { commands } = withManifestWords(
    getTexts('1030', 'english'),
    new EntityModel(manifest, '1030'),
  );
  expect(commands.create).toBe('Tilføj');
  expect(commands.createOf('Opgave')).toBe('Tilføj Opgave');
  expect(commands.saveAndClose).toBe('Done');
  expect(commands.delete).toBe('Delete');
});
