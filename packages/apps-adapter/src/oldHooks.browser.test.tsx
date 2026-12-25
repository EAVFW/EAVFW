import { useEffect, useState } from 'react';
import type { IRecord } from '@eavfw/manifest';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { withTaskForm, withTaskView } from '../../core/src/testAppManifest';
import { button, isAt, row, server, textbox } from '../../core/src/testPage';
import { loadAdapter, openApp } from './testAdapter';
import type { OldApps, OldForms } from './testAdapter';

function registerListCommands(apps: OldApps) {
  const { useRibbon, useSelectionContext, useModelDrivenViewContext } = apps;
  function Rename({ name }: { name: string }) {
    const { selection, selectionDetails } = useSelectionContext();
    const { mutate } = useModelDrivenViewContext();
    const chosen = selection.getSelection();
    const onClick = () => {
      for (const { id } of chosen) {
        const found = server.tables.Tasks.find((task) => task.id === id);
        Object.assign(found ?? {}, { name: `Renamed ${id}` });
      }
      mutate();
    };
    const disabled = chosen.length === 0;
    const look = { title: 'Gives them a new name', iconProps: { iconName: 'Rename' } };
    useRibbon().registerButton({ key: name, text: 'Rename', ...look, disabled, onClick }, [
      selectionDetails,
    ]);
    return <p>{selectionDetails}</p>;
  }
  apps.RegistereRibbonButton('Rename', ({ key }) => <Rename key={key} name={key} />);
}

interface OverviewProps {
  items?: IRecord[];
  recordRouteGenerator?: (record: IRecord) => string;
}

function registerViews(apps: OldApps) {
  function Overview({ items = [], recordRouteGenerator }: OverviewProps) {
    const { currentEntityName } = apps.useAppInfo();
    const addresses = items.map((item) => recordRouteGenerator?.(item));
    return <p>{`Every ${currentEntityName}: ${addresses.join(' ')}`}</p>;
  }
  apps.RegistereView('Overview', Overview);
}

function registerFormCommands(apps: OldApps, { useEAVForm }: OldForms) {
  function Fill({ name }: { name: string }) {
    const { registerButton, events } = apps.useRibbon();
    const [notes, { onChange }] = useEAVForm(({ formValues }) => formValues.notes);
    const { addMessage, removeMessage } = apps.useMessageContext();
    const onClick = () => {
      onChange((values) => void (values.notes = 'First'));
      onChange((values) => void (values.notes = `${String(values.notes)}, second`));
      addMessage('filled', () => (
        <button onClick={() => removeMessage('filled')}>It is filled in</button>
      ));
    };
    registerButton({ key: name, text: 'Fill in', onClick }, []);
    const leave = () => events.emit('onSaveAndClose');
    registerButton({ key: 'leave', text: 'Save and leave', onClick: leave }, []);
    return <p>{`Notes are ${String(notes)}`}</p>;
  }
  apps.RegistereRibbonButton('Fill', ({ key }) => <Fill key={key} name={key} />);

  function Look({ name }: { name: string }) {
    const { record, addExpand, mutate } = apps.useFormChangeHandlerProvider();
    const progress = apps.useProgressBarContext();
    const [isLooking, setIsLooking] = useState(false);
    useEffect(() => addExpand('comments'), [addExpand]);
    const onClick = () => {
      if (isLooking) progress.hideProgressBar();
      else progress.showIndeterminateProgressIndicator();
      setIsLooking(!isLooking);
      mutate();
    };
    apps.useRibbon().registerButton({ key: name, text: 'Look', onClick }, [isLooking]);
    const comments = (record?.comments ?? []) as unknown[];
    return <p>{`${comments.length} comments on ${String(record?.name)}`}</p>;
  }
  apps.RegistereRibbonButton('Look', ({ key }) => <Look key={key} name={key} />);

  const workflow = {
    actions: { fill: { type: 'UpdateRecord', inputs: { data: { notes: 'Done' } } } },
  };
  const iconProps = { iconName: 'Completed' };
  function Finish({ name }: { name: string }) {
    apps
      .useRibbon()
      .registerButton(
        { key: name, text: 'Finish', title: 'Ends the task', iconProps, workflow },
        [],
      );
    return null;
  }
  apps.RegistereRibbonButton('Finish', ({ key }) => <Finish key={key} name={key} />);
  apps.RegisterWorkflowRibbonButton('Send', {
    workflow: 'SendTask',
    text: 'Send',
    title: 'Sends it',
    iconProps: { iconName: 'Send' },
  });
}

/** For a lookup. What it edits is the record the lookup points at. */
function registerControls(apps: OldApps, { useEAVForm }: OldForms) {
  function Plan(props: Record<string, unknown>) {
    const settings = props['x-control-props'] as { suffix: string };
    const [project, { onChange }] = useEAVForm(({ formValues }) => formValues.project);
    const { name, ...others } = project as { name: string };
    const change = () =>
      onChange((values) => void (values.project = { ...others, name: name + settings.suffix }));
    return <button onClick={change}>{`Plan of ${name}`}</button>;
  }
  apps.RegisterControl('Plan', Plan);
}

const adaptRegistrations = await loadAdapter((apps, forms) => {
  registerControls(apps, forms);
  registerListCommands(apps);
  registerViews(apps);
  registerFormCommands(apps, forms);
});

const openTask = (...ribbon: string[]) =>
  openApp(
    '/task/t1',
    withTaskForm({ ribbon: Object.fromEntries(ribbon.map((name) => [name, {}])) }),
    adaptRegistrations(),
  );

it('gives a command above a list the selected rows, and fetches the list again', async () => {
  await openApp('/task', withTaskView({ ribbon: { Rename: {} } }), adaptRegistrations());
  await expect.element(page.getByText('No items selected')).toBeVisible();
  await expect.element(button('Rename')).toHaveAttribute('aria-disabled', 'true');
  await expect.element(button('Rename')).toHaveAttribute('title', 'Gives them a new name');
  await row('Task 2').getByRole('checkbox').click();
  await expect.element(page.getByText('1 item selected: Task 2')).toBeVisible();
  await button('Rename').click();
  await expect.element(row('Renamed t2')).toBeVisible();
});

it('draws a view registered the old way in place of the list', async () => {
  await openApp('/task', withTaskView({ type: 'Overview' }), adaptRegistrations());
  await expect.element(page.getByText('Every task: /task/t1 /task/t2')).toBeVisible();
  await expect.element(page.getByRole('table')).not.toBeInTheDocument();
});

it('lets old code change the form, one change after the other, and show a message', async () => {
  await openTask('Fill');
  await button('Fill in').click();
  await expect.element(textbox('Notes')).toHaveValue('First, second');
  await expect.element(page.getByText('Notes are First, second')).toBeVisible();
  await button('It is filled in').click();
  await expect.element(button('It is filled in')).not.toBeInTheDocument();
});

it('saves and goes back when old code asks for it', async () => {
  await openApp('/task', withTaskForm({ ribbon: { Fill: {} } }), adaptRegistrations());
  await page.getByRole('link', { name: 'Task 1' }).click();
  await button('Fill in').click();
  await button('Save and leave').click();
  await isAt('/task');
  expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ notes: 'First, second' }]);
});

it('gives old code the record with what it wants beside it, and the progress bar', async () => {
  const comments = [{ id: 'c1' }, { id: 'c2' }];
  server.override = ({ url }) =>
    url.searchParams.get('$expand') === 'comments'
      ? { body: { value: { ...server.tables.Tasks[0], comments } } }
      : undefined;
  await openTask('Look');
  await expect.element(page.getByText('2 comments on Task 1')).toBeVisible();
  server.tables.Tasks[0].name = 'Task 1, renamed';
  comments.push({ id: 'c3' });
  await button('Look').click();
  await expect.element(page.getByText('3 comments on Task 1, renamed')).toBeVisible();
  await expect.element(page.getByRole('progressbar')).toBeVisible();
  await button('Look').click();
  await expect.element(page.getByRole('progressbar')).not.toBeInTheDocument();
});

it('keeps the title and the icon of an old button', async () => {
  const expectLook = async (name: string, title: string, icon: string) => {
    await expect.element(button(name)).toHaveAttribute('title', title);
    expect(button(name).element().querySelector('[data-icon-name]')).toHaveAttribute(
      'data-icon-name',
      icon,
    );
  };
  await openTask('Finish', 'Send');
  await expectLook('Finish', 'Ends the task', 'Completed');
  await expectLook('Send', 'Sends it', 'Send');
});

it('does the actions old code gives a button', async () => {
  await openTask('Finish');
  await button('Finish').click();
  await expect.element(textbox('Notes')).toHaveValue('Done');
});

it('gives an old control its settings, and saves what it changes behind a lookup', async () => {
  const control = { type: 'Plan', suffix: ', second part' };
  const place = { tab: 'GENERAL', column: 'FIRST', section: 'A' };
  const columns = { 'Project Id': { ...place, control } };
  await openApp('/task/t1', withTaskForm({ columns }), adaptRegistrations());
  await expect.element(button('Plan of Garden')).toBeVisible();
  const [read] = server.sent('GET').filter(({ url }) => url.pathname.endsWith('/records/t1'));
  expect(read.url.searchParams.get('$expand')).toBe('project');
  await button('Plan of Garden').click();
  await expect.element(button('Plan of Garden, second part')).toBeVisible();
  await button('Save').click();
  await expect
    .poll(() => server.sent('PATCH')[0]?.body)
    .toEqual({ project: { id: 'p1', name: 'Garden, second part' } });
});

it('starts a workflow registered the old way, and shows what it changed', async () => {
  server.override = ({ method, url: { pathname } }) => {
    if (!pathname.includes('/workflows/')) return undefined;
    if (method === 'POST') server.tables.Tasks[0].name = 'Task 1, sent';
    if (pathname.endsWith('/metadata')) return { body: {} };
    if (method === 'POST') return { body: { id: 'r1' } };
    return { body: { completed: true, status: 'Succeded', body: {}, actions: {} } };
  };
  await openTask('Send');
  await button('Send').click();
  await expect.element(textbox('Name')).toHaveValue('Task 1, sent');
});
