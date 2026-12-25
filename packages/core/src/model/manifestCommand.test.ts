import { expect, it } from 'vitest';

import { getCommandLabel, readManifestCommand, runActions } from './manifestCommand';
import type { FormAction } from './manifestCommand';

const fill = { type: 'UpdateRecord', inputs: { data: { status: 2 } } };
const store = { type: 'SaveForm', runAfter: { Fill: ['Succeeded'] } };

const read = (actions: object): FormAction[] => {
  const command = readManifestCommand({ workflow: { actions } });
  return command?.kind === 'actions' ? command.actions : [];
};

const run = async (actions: FormAction[], failing: string[] = []) => {
  const done: string[] = [];
  const isOk = await runActions(actions, async ({ name }) => {
    done.push(name);
    return !failing.includes(name);
  });
  return { done, isOk };
};

it('reads a workflow by its name, and actions with what they need', () => {
  expect(readManifestCommand({ workflow: 'Send' })).toEqual({ kind: 'workflow', workflow: 'Send' });
  expect(read({ Fill: fill, Store: store })).toEqual([
    { name: 'Fill', type: 'UpdateRecord', data: { status: 2 }, runAfter: {} },
    { name: 'Store', type: 'SaveForm', data: {}, runAfter: { Fill: ['Succeeded'] } },
  ]);
});

it('does not read what nobody can do', () => {
  expect(readManifestCommand({ text: 'Export' })).toBeNull();
  expect(readManifestCommand({ workflow: { actions: {} } })).toBeNull();
  expect(readManifestCommand({ workflow: { actions: { Mail: { type: 'SendMail' } } } })).toBeNull();
});

it('does the actions in the order they wait for each other', async () => {
  const actions = read({ Store: store, Fill: fill });
  expect(await run(actions)).toEqual({ done: ['Fill', 'Store'], isOk: true });
});

it('stops when an action it waits for has failed, and goes on where that is wanted', async () => {
  const again = { type: 'UpdateRecord', runAfter: { Fill: ['Failed'] } };
  const actions = read({ Fill: fill, Store: store, Again: again });
  expect(await run(actions, ['Fill'])).toEqual({ done: ['Fill', 'Again'], isOk: false });
});

it('takes the words of the language, then the text, then the name', () => {
  const settings = { text: 'Accept', locale: { 1030: { text: 'Godkend' } } };
  expect(getCommandLabel('accept', settings, '1030')).toBe('Godkend');
  expect(getCommandLabel('accept', settings, '1033')).toBe('Accept');
  expect(getCommandLabel('accept', {}, '1033')).toBe('accept');
});
