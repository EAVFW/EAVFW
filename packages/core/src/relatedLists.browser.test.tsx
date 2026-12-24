import type { AttributeDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { testAppManifest, withTask } from './testAppManifest';
import { button, open, PRESETS, row, server, tab, textbox } from './testPage';

const { attributes, views } = testAppManifest.entities.Task;

/** Tasks whose lookup has other settings, for the list on the project's page or as a whole. */
function withLookup(form: object, type: object = {}, viewRibbon?: object) {
  const place = { type: 'Main', tab: 'TASKS', column: 'FIRST', section: 'A' };
  const lookup = {
    ...attributes['Project Id'],
    type: {
      type: 'lookup',
      referenceType: 'Project',
      forms: { Main: { ...place, ...form } },
      ...type,
    },
  } as unknown as AttributeDefinition;
  return withTask({
    attributes: { ...attributes, 'Project Id': lookup },
    views: { ...views, All: { ...views?.All, ribbon: viewRibbon } } as typeof views,
  });
}

const openTasks = '/project/p1?tabName=TASKS';
const warning = page.getByText('This page uses features that are not supported yet');

describe.each(PRESETS)('a related list with the %s preset', (_, preset) => {
  it('takes its commands from the lookup', async () => {
    const manifest = withLookup({ ribbon: { new: { visible: false } } });
    await open(openTasks, { preset, manifest });
    await expect.element(row('Task 1')).toBeVisible();
    await expect.element(button('Delete')).toBeVisible();
    await expect.element(button('New Task')).not.toBeInTheDocument();
  });

  it('takes them from the view when the lookup says nothing, and never from both', async () => {
    const viewRibbon = { new: { visible: false } };
    const fromView = await open(openTasks, { preset, manifest: withLookup({}, {}, viewRibbon) });
    await expect.element(button('Delete')).toBeVisible();
    await expect.element(button('New Task')).not.toBeInTheDocument();
    await fromView.unmount();

    const manifest = withLookup({ ribbon: { delete: { visible: false } } }, {}, viewRibbon);
    await open(openTasks, { preset, manifest });
    await expect.element(button('New Task')).toBeVisible();
    await expect.element(button('Delete')).not.toBeInTheDocument();
  });

  it("names the lookup's commands that are not supported on the page of the parent", async () => {
    const ribbon = { new: { visible: '@equals(1, 2)' }, export: {} };
    await open('/project/p1', { preset, manifest: withLookup({ ribbon }) });
    await expect.element(warning).toBeVisible();
    await expect.element(page.getByText('Tasks: new: visible, Tasks: export')).toBeVisible();
  });

  it("names the view's commands that are not supported only when it uses them", async () => {
    const viewRibbon = { export: {} };
    const fromView = await open(openTasks, { preset, manifest: withLookup({}, {}, viewRibbon) });
    await expect.element(page.getByText('export')).toBeVisible();
    await fromView.unmount();

    const manifest = withLookup({ ribbon: { new: { visible: false } } }, {}, viewRibbon);
    await open(openTasks, { preset, manifest });
    await expect.element(row('Task 1')).toBeVisible();
    await expect.element(warning).not.toBeInTheDocument();
  });

  it.each(['split', 'inline'])('names a list over a lookup that is %s', async (option) => {
    const manifest = withLookup(
      {},
      { [option]: true, referenceType: undefined, referenceTypes: ['Project'] },
    );
    await open('/project/p1', { preset, manifest });
    await expect.element(page.getByText(`Tasks: ${option}`)).toBeVisible();
    await expect.element(textbox('Name')).toHaveValue('Garden');
    await tab('Tasks').click();
    await expect.element(textbox('Name')).not.toBeInTheDocument();
    expect(page.getByRole('table').elements()).toEqual([]);
    expect(server.lists('Tasks')).toEqual([]);
  });

  it('shows the list of a lookup that can point at more than one entity', async () => {
    const references = { referenceType: undefined, referenceTypes: ['Task', 'Project'] };
    await open(openTasks, { preset, manifest: withLookup({}, references) });
    await expect.element(row('Task 1')).toBeVisible();
    expect(server.lists('Tasks').at(-1)?.get('$filter')).toBe('projectid eq p1');
  });

  it('shows only the records of the parent that pass the filter of the lookup', async () => {
    await open(openTasks, {
      preset,
      manifest: withLookup({ filter: 'status eq 0 or hours gt 5' }),
    });
    await expect.element(row('Task 1')).toBeVisible();
    expect(server.lists('Tasks').at(-1)?.get('$filter')).toBe(
      '(projectid eq p1) and (status eq 0 or hours gt 5)',
    );
    await expect.element(warning).not.toBeInTheDocument();
  });
});
