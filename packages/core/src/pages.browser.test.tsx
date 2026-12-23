import { htmlKit, HtmlRoot } from '@eavfw/kit-contract';
import type { ManifestDefinition } from '@eavfw/manifest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import type { CustomControlProps } from './EavProvider';
import { classicPreset, modernPreset } from './preset';
import { TestApp, TestServer } from './testApp';
import type { TestAppProps } from './testApp';
import { testAppManifest, testRecords } from './testAppManifest';

// `@eavfw/manifest` reads its base address from `process.env` when it loads.
vi.hoisted(() => Object.assign(globalThis, { process: { env: {} } }));

const server = new TestServer();

beforeEach(() => {
  server.reset({
    Projects: [testRecords.project('p1', 'Garden'), testRecords.project('p2', 'House')],
    Tasks: [1, 2, 3].map(testRecords.task),
  });
  vi.stubGlobal('fetch', server.fetch);
});
afterEach(() => vi.unstubAllGlobals());

const open = (start: string, props: Partial<TestAppProps> = {}) =>
  render(
    <HtmlRoot>
      <TestApp
        start={start}
        kit={htmlKit}
        preset={classicPreset}
        manifest={testAppManifest}
        renderAddress={(address) => <output data-testid="address">{address}</output>}
        {...props}
      />
    </HtmlRoot>,
  );

const button = (name: string) => page.getByRole('button', { name, exact: true });
const textbox = (name: string) => page.getByRole('textbox', { name });
const dialog = (name: string) => page.getByRole('dialog', { name });
const isAt = (address: string) =>
  expect.element(page.getByTestId('address')).toHaveTextContent(new RegExp(`^${escape(address)}$`));
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const row = (name: string) => page.getByRole('row').filter({ hasText: name });

describe('frame', () => {
  it('shows only the navigation the user has a role for', async () => {
    await open('/task');
    const navigation = page.getByRole('navigation');
    await expect.element(navigation.getByRole('link', { name: 'Projects' })).toBeVisible();
    await expect
      .element(navigation.getByRole('link', { name: 'Tasks', exact: true }))
      .toHaveAttribute('aria-current', 'page');
    await expect
      .element(navigation.getByRole('link', { name: 'For managers' }))
      .not.toBeInTheDocument();
    await expect.element(page.getByRole('link', { name: 'Planner' })).toBeVisible();
  });

  it('draws no navigation when nobody is signed in', async () => {
    await open('/project', { user: null });
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
  });

  it('keeps the choice to fold the navigation from page to page', async () => {
    await open('/task');
    await button('Collapse navigation').click();
    await page.getByRole('link', { name: 'Task 1' }).click();
    await isAt('/task/t1');
    await expect.element(button('Expand navigation')).toBeVisible();
  });

  it('puts the navigation over the page on a narrow screen and closes it after a choice', async () => {
    await page.viewport(400, 800);
    try {
      await open('/task');
      await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
      await button('Show or hide navigation').click();
      await page.getByRole('navigation').getByRole('link', { name: 'Projects' }).click();
      await isAt('/project');
      await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
    } finally {
      await page.viewport(1280, 800);
    }
  });

  it('shows progress while a page is waiting for the server', async () => {
    let release: () => void = () => undefined;
    const wait = new Promise<void>((resolve) => (release = resolve));
    server.override = () => wait.then(() => ({ body: { items: [], count: 0 } }));
    await open('/task');
    await expect.element(page.getByRole('progressbar')).toBeInTheDocument();
    release();
    await expect.element(page.getByRole('progressbar')).not.toBeInTheDocument();
  });
});

describe('list', () => {
  it('sorts by the view first, and by the column panel after that', async () => {
    await open('/task');
    await expect.element(row('Task 1')).toBeVisible();
    expect(server.lists('Tasks').at(-1)?.get('$orderby')).toBe('hours desc');
    expect(server.lists('Tasks').at(-1)?.get('$top')).toBe('100');

    await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click();
    await dialog('Filter Name').getByRole('button', { name: 'A to Z' }).click();
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$orderby')).toBe('name asc');
    await expect.element(dialog('Filter Name')).not.toBeInTheDocument();
    await expect
      .element(page.getByRole('columnheader', { name: 'Name' }))
      .toHaveAttribute('aria-sort', 'ascending');
  });

  it('sorts from the header when the preset says so', async () => {
    await open('/task', { preset: modernPreset });
    await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').first().click();
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$orderby')).toBe('name asc');
    await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').first().click();
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$orderby')).toBe('name desc');
  });

  it('filters a column, says so, and clears it again', async () => {
    await open('/task');
    const header = page.getByRole('columnheader', { name: 'Hours' });
    await header.getByRole('button').click();
    const panel = dialog('Filter Hours');
    await panel.getByRole('textbox', { name: 'Value' }).fill('many');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect.element(panel.getByText('Enter a number')).toBeVisible();

    await panel.getByRole('textbox', { name: 'Value' }).fill('1.5');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$filter')).toBe('hours eq 1.5');
    await expect.element(header.getByRole('img', { name: 'Filtered' })).toBeInTheDocument();

    await header.getByRole('button').click();
    await expect.element(panel.getByRole('textbox', { name: 'Value' })).toHaveValue('1.5');
    await panel.getByRole('button', { name: 'Clear' }).click();
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$filter')).toBe(null);
  });

  it('pages, and forgets the selection on the way', async () => {
    server.tables.Tasks = Array.from({ length: 30 }, (_, index) => testRecords.task(index + 1));
    await open('/task', { preset: { ...classicPreset, rowsPerPage: 25 } });
    await expect.element(page.getByText('1 - 25 of 30 (0 selected)')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Select all' }).click();
    await expect.element(page.getByText('1 - 25 of 30 (25 selected)')).toBeVisible();
    await button('Next page').click();
    await expect.element(page.getByText('26 - 30 of 30 (0 selected)')).toBeVisible();
    await expect.element(page.getByText('Page 2')).toBeVisible();
    await expect.element(button('Next page')).toBeDisabled();
  });

  it('opens a record with a double click, and the record a lookup points at', async () => {
    await open('/task');
    await row('Task 2').getByText('Open').dblClick();
    await isAt('/task/t2');
    await button('Back').click();
    await row('Task 2').getByRole('link', { name: 'Garden' }).click();
    await isAt('/project/p1');
  });

  it('deletes the selected records after asking, and keeps the ones that failed', async () => {
    server.override = ({ method, url }) =>
      method === 'DELETE' && url.pathname.endsWith('t2') ? { status: 409 } : undefined;
    await open('/task');
    await expect.element(button('Delete')).toHaveAttribute('aria-disabled', 'true');
    await row('Task 1').getByRole('checkbox').click();
    await row('Task 2').getByRole('checkbox').click();

    await button('Delete').click();
    const question = page.getByRole('alertdialog');
    await question.getByRole('button', { name: 'Cancel' }).click();
    expect(server.sent('DELETE')).toEqual([]);

    await button('Delete').click();
    await question.getByRole('button', { name: 'Delete' }).click();
    await expect.element(row('Task 1')).not.toBeInTheDocument();
    await expect.element(page.getByRole('alert')).toHaveTextContent('HTTP 409');
    await expect.element(row('Task 2').getByRole('checkbox')).toBeChecked();
    await expect.element(page.getByText('1 - 2 of 2 (1 selected)')).toBeVisible();
  });

  it('says when there is nothing, and when the list could not be loaded', async () => {
    server.tables.Projects = [];
    const { unmount } = await open('/project');
    await expect.element(page.getByText('Nothing here yet')).toBeVisible();
    await unmount();

    server.override = () => ({ status: 500 });
    await open('/project');
    await expect.element(page.getByRole('alert')).toBeVisible();
    await expect.element(page.getByText('Nothing here yet')).not.toBeInTheDocument();
  });

  it('has an address for each view, and leaves out those the user may not see', async () => {
    await open('/task');
    const picker = page.getByRole('combobox', { name: 'View' });
    await expect.element(picker.getByRole('option', { name: 'Managed' })).not.toBeInTheDocument();
    await picker.selectOptions('Late');
    await isAt('/task?view=Late');
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$filter')).toBe('status eq 0');
  });
});

describe('record', () => {
  it('creates a record and opens it without asking about the changes', async () => {
    await open('/task');
    await button('New').click();
    await isAt('/task/new');
    await expect
      .element(page.getByRole('tab', { name: 'More' }))
      .toHaveAttribute('aria-disabled', 'true');
    await textbox('Name').fill('Paint');
    await textbox('Hours').fill('2.5');
    await page.getByLabelText('Due').fill('2026-03-04');
    await page.getByRole('checkbox', { name: 'Done' }).click();
    await page.getByRole('combobox', { name: 'Status' }).selectOptions('Closed');
    await button('Save').click();
    await isAt('/task/created-4');
    await expect.element(page.getByText('Saved')).toBeVisible();
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
    await expect.element(page.getByRole('heading', { name: 'Paint' })).toBeVisible();
    expect(server.sent('POST')[0].body).toEqual({
      name: 'Paint',
      hours: 2.5,
      due: '2026-03-04',
      done: true,
      status: 1,
    });
  });

  it('saves only what was changed', async () => {
    await open('/task/t1');
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
    await textbox('Notes').fill('Bring a ladder');
    await button('Save').click();
    await expect.element(page.getByText('Saved')).toBeVisible();
    expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ notes: 'Bring a ladder' }]);
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
  });

  it('saves and closes', async () => {
    await open('/task');
    await page.getByRole('link', { name: 'Task 1' }).click();
    await textbox('Name').fill('Renamed');
    await button('More ways to save').click();
    await page.getByRole('menuitem', { name: 'Save and Close' }).click();
    await isAt('/task');
    await expect.element(row('Renamed')).toBeVisible();
  });

  it('shows what is missing at the field and in the tab', async () => {
    await open('/task/t1');
    await page.getByRole('tab', { name: 'More' }).click();
    await isAt('/task/t1?tabName=MORE');
    await textbox('Budget').fill('');
    await button('Save').click();
    await expect.element(textbox('Budget')).toHaveAttribute('aria-invalid', 'true');
    await expect.element(page.getByRole('tab', { name: /^More - / })).toBeVisible();
    expect(server.sent('PATCH')).toEqual([]);
    await textbox('Budget').fill('7');
    await expect.element(textbox('Budget')).not.toHaveAttribute('aria-invalid');
  });

  it('shows errors from the server, also for a field that is not on the form', async () => {
    server.override = ({ method }) =>
      method === 'PATCH'
        ? {
            status: 400,
            body: {
              errors: [
                { Error: 'Too long', AttributeSchemaName: 'Name' },
                { Error: 'Is in use', AttributeSchemaName: 'Id' },
              ],
            },
          }
        : undefined;
    await open('/task/t1');
    await textbox('Name').fill('Much too long');
    await button('Save').click();
    await expect.element(page.getByText('Too long')).toBeVisible();
    await expect.element(page.getByRole('alert')).toHaveTextContent('id: Is in use');
  });

  it('starts on the tab in the address', async () => {
    await open('/task/t1?tabName=MORE');
    await expect.element(textbox('Budget')).toBeVisible();
  });

  it('fills a new record from the address', async () => {
    await open('/task/new?name=Paint&status=1&projectid=p2');
    await expect.element(textbox('Name')).toHaveValue('Paint');
    await expect.element(page.getByRole('combobox', { name: 'Status' })).toHaveValue('1');
    await expect.element(page.getByRole('combobox', { name: 'Project Id' })).toHaveValue('House');
  });

  it('says when the record could not be loaded', async () => {
    await open('/task/missing');
    await expect.element(page.getByRole('alert')).toBeVisible();
    await expect.element(page.getByRole('tabpanel')).not.toBeInTheDocument();
  });

  it('chooses and clears a record in a lookup', async () => {
    await open('/task/t1');
    const lookup = page.getByRole('combobox', { name: 'Project Id' });
    await expect.element(lookup).toHaveValue('Garden');
    await lookup.click();
    await lookup.fill("O'Hara");
    await expect
      .poll(() => server.lists('Projects').at(-1)?.get('$filter'))
      .toBe("contains(name,'O''Hara')");
    await page.getByRole('option', { name: 'House' }).click();
    await expect.element(lookup).toHaveValue('House');
    await button('Save').click();
    await expect.poll(() => server.sent('PATCH').at(-1)?.body).toEqual({ projectid: 'p2' });
  });

  it('makes a new record from a lookup and saves both at once', async () => {
    await open('/task/new?name=Paint&projectid=p2');
    const lookup = page.getByRole('combobox', { name: 'Project Id' });
    await lookup.click();
    await page.getByRole('tabpanel').getByRole('button', { name: 'New' }).click();
    const form = page.getByRole('dialog', { name: 'New Project' });
    await form.getByRole('button', { name: 'Save' }).click();
    await expect
      .element(form.getByRole('textbox', { name: 'Name' }))
      .toHaveAttribute('aria-invalid', 'true');
    await form.getByRole('textbox', { name: 'Name' }).fill('Shed');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect.element(lookup).toHaveValue('Shed');
    expect(server.sent('POST')).toEqual([]);
    await button('Save').click();
    await expect
      .poll(() => server.sent('POST').at(-1)?.body)
      .toEqual({ name: 'Paint', project: { name: 'Shed' } });
  });

  it('shows related records, and gives a new one its parent', async () => {
    await open('/project/p1');
    await page.getByRole('tab', { name: 'Tasks' }).click();
    await expect.element(row('Task 1')).toBeVisible();
    expect(server.lists('Tasks').at(-1)?.get('$filter')).toBe('projectid eq p1');
    await button('New Task').click();
    await isAt('/task/new?projectid=p1');
    await expect.element(page.getByRole('combobox', { name: 'Project Id' })).toHaveValue('Garden');
  });
});

it('draws a control the app has registered, and says so when one is missing', async () => {
  const { Task } = testAppManifest.entities;
  const main = Task.forms?.Main;
  const withControl = (control: string) =>
    ({
      ...testAppManifest,
      entities: {
        ...testAppManifest.entities,
        Task: {
          ...Task,
          forms: {
            Main: {
              ...main,
              columns: { ...main?.columns, Name: { ...main?.columns.Name, control } },
            },
          },
        },
      },
    }) as unknown as ManifestDefinition;
  const controls = {
    Shout: ({ value, onChange }: CustomControlProps) => (
      <button onClick={() => onChange(`${String(value)}!`)}>{String(value)}</button>
    ),
  };
  const { unmount } = await open('/task/t1', { manifest: withControl('Shout'), controls });
  await button('Task 1').click();
  await expect.element(button('Task 1!')).toBeVisible();
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
  await unmount();

  await open('/task/t1', { manifest: withControl('Whisper'), controls });
  await expect.element(page.getByRole('tabpanel').getByRole('alert')).toBeVisible();
  await expect.element(page.getByText('Name: Whisper')).toBeVisible();
});

describe('leaving with unsaved changes', () => {
  const change = async () => {
    await open('/task');
    await page.getByRole('link', { name: 'Task 1' }).click();
    await textbox('Notes').fill('Not saved');
    await page.getByRole('navigation').getByRole('link', { name: 'Projects' }).click();
    await expect.element(page.getByRole('alertdialog')).toBeVisible();
    await isAt('/task/t1');
    return page.getByRole('alertdialog');
  };

  it('asks when going back as well', async () => {
    await open('/task');
    await page.getByRole('link', { name: 'Task 1' }).click();
    await textbox('Notes').fill('Not saved');
    await button('Back').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Leave page' }).click();
    await isAt('/task');
  });

  it('stays', async () => {
    const question = await change();
    await question.getByRole('button', { name: 'Stay here' }).click();
    await expect.element(question).not.toBeInTheDocument();
    await isAt('/task/t1');
    await expect.element(textbox('Notes')).toHaveValue('Not saved');
  });

  it('leaves without saving', async () => {
    const question = await change();
    await question.getByRole('button', { name: 'Leave page' }).click();
    await isAt('/project');
    expect(server.sent('PATCH')).toEqual([]);
  });

  it('saves and goes on', async () => {
    const question = await change();
    await question.getByRole('button', { name: 'Save and continue' }).click();
    await isAt('/project');
    expect(server.sent('PATCH')).toHaveLength(1);
  });

  it('stays when the save fails', async () => {
    server.override = ({ method }) => (method === 'PATCH' ? { status: 500 } : undefined);
    const question = await change();
    await question.getByRole('button', { name: 'Save and continue' }).click();
    await expect.element(question).not.toBeInTheDocument();
    await isAt('/task/t1');
    await expect.element(page.getByRole('alert')).toHaveTextContent('HTTP 500');
  });
});
