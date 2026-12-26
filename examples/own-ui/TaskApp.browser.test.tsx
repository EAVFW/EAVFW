import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { testAppManifest, testRecords, withTask } from '../../packages/core/src/testAppManifest';
import { button, row, server, textbox } from '../../packages/core/src/testPage';
import { OwnUi } from './OwnUi';

const start = window.location.href;

beforeEach(() => {
  server.reset({
    Tasks: Array.from({ length: 12 }, (_, index) => testRecords.task(index + 1)),
    Projects: [testRecords.project('p1', 'Garden'), testRecords.project('p2', 'Kitchen')],
  });
});
afterEach(() => window.history.replaceState(null, '', start));

const asRole = (role: string) => ({ body: { sub: 'u1', name: 'Test User', role } });

/** Opens the app at an address, as a signed-in user with a role. */
function open(address: string, role = 'Manager', manifest = testAppManifest) {
  const { override } = server;
  server.override = (request) =>
    request.url.pathname === '/.auth/me' ? asRole(role) : override(request);
  window.history.pushState(null, '', `/crm${address}`);
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <OwnUi manifestJson={JSON.parse(JSON.stringify(manifest))} base="/crm" />
    </SWRConfig>,
  );
}

/** Answers every request with the method by saying no. */
const refuse = (method: string, answer: object = { status: 403 }) => {
  server.override = (request) => (request.method === method ? answer : undefined);
};
const isAt = (address: string) =>
  expect.poll(() => window.location.pathname + window.location.search).toBe(`/crm${address}`);
const lastQuery = (name: string) => server.lists('Tasks').at(-1)?.get(name);
const alert = page.getByRole('alert');
const question = page.getByRole('alertdialog');
const status = page.getByRole('status');

it('asks nobody who is not signed in to look at an empty page', async () => {
  server.override = ({ url }) => (url.pathname === '/.auth/me' ? { status: 401 } : undefined);
  await render(<OwnUi manifestJson={testAppManifest} />);
  await expect.element(alert).toHaveTextContent('You are not signed in.');
});

describe('the list', () => {
  it('is what the app begins with', async () => {
    await open('');
    await expect.element(row('Task 10')).toBeVisible();
  });

  it('has the names, the columns and the order of the manifest', async () => {
    await open('/task');
    await expect.element(page.getByRole('heading', { name: 'To do' })).toBeVisible();
    await expect.element(page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
    await expect.element(row('Task 10')).toHaveTextContent('Task 1010OpenGarden');
    expect(lastQuery('$orderby')).toBe('hours desc');
    await expect.element(page.getByRole('link', { name: 'Tasks (12 open)' })).toBeVisible();
  });

  it('keeps the search, the order and the page in the address, also after Back', async () => {
    await open('/task');
    await page.getByRole('searchbox').fill('Task');
    await button('Name').click();
    await button('Next page').click();
    await isAt('/task?search=Task&sort=name&page=2');
    await row('Task 12').getByRole('link').click();
    await isAt('/task/t12');
    window.history.back();
    await expect.element(page.getByText('Page 2 of 2')).toBeVisible();
    await expect.element(page.getByRole('searchbox')).toHaveValue('Task');
    expect(lastQuery('$orderby')).toBe('name asc');
    expect(lastQuery('$skip')).toBe('10');
    await page.getByRole('searchbox').fill('paint');
    await isAt('/task?search=paint&sort=name');
    await expect.poll(() => lastQuery('$filter')).toContain("contains(name,'paint')");
  });

  it('keeps a filter in the address, also after Back', async () => {
    const filter = page.getByLabelText('Status');
    await open('/task');
    await filter.selectOptions('Closed');
    await expect.poll(() => lastQuery('$filter')).toBe('status eq 1');
    await row('Task 10').getByRole('link').click();
    await isAt('/task/t10');
    window.history.back();
    await expect.element(filter).toHaveValue('1');
    await filter.selectOptions('All');
    await isAt('/task');
  });

  it('begins with the filter of a link', async () => {
    const filters = { Status: { operator: 'equals', value: 1 } };
    await open(`/task?filters=${encodeURIComponent(JSON.stringify(filters))}`);
    await expect
      .poll(() => server.lists('Tasks').map((query) => query.get('$filter')))
      .toContain('status eq 1');
  });

  it('is shown without filters when the address has some that cannot be read', async () => {
    await open('/task?filters={Status');
    await expect.element(row('Task 10')).toBeVisible();
    await isAt('/task');
  });

  it('is shown from the beginning by the menu, and as it was by Back', async () => {
    const search = page.getByRole('searchbox');
    await open('/task');
    await search.fill('Task 1');
    await isAt('/task?search=Task+1');
    await page.getByRole('link', { name: /^Tasks/ }).click();
    await expect.element(search).toHaveValue('');
    await isAt('/task');
    window.history.back();
    await expect.element(search).toHaveValue('Task 1');
  });

  it('asks before it deletes, and says what could not be deleted', async () => {
    refuse('DELETE');
    await open('/task');
    await row('Task 2').getByRole('checkbox').click();
    await button('Delete').first().click();
    await question.getByRole('button', { name: 'Delete' }).click();
    await expect.element(alert).toHaveTextContent('You do not have access to do this');
    await expect.element(row('Task 2')).toBeVisible();
  });

  it('hides a command from those who do not have the role', async () => {
    await open('/task', 'Editor');
    await expect.element(button('New')).toBeVisible();
    await expect.element(button('Delete')).not.toBeInTheDocument();
  });
});

describe('a record', () => {
  it('says what is missing, and sends only what has changed', async () => {
    await open('/task/t1');
    await textbox('Name').fill('');
    await button('Save').click();
    await expect.element(page.getByText('Fill in this field')).toBeVisible();
    expect(server.sent('PATCH')).toHaveLength(0);
    await expect.element(textbox('Name')).toHaveFocus();
    await textbox('Name').fill('Painting');
    await page.getByLabelText('Done').click();
    await page.getByLabelText('Status').selectOptions('Closed');
    await button('Save').click();
    await expect.element(status).toHaveTextContent('Saved');
    expect(server.sent('PATCH')[0].body).toEqual({ name: 'Painting', done: true, status: 1 });
  });

  it('finds a record to point at by typing, and lets go of it again', async () => {
    await open('/task/t1');
    const project = page.getByRole('combobox', { name: 'Project Id' });
    await expect.element(project).toHaveValue('Garden');
    await project.fill('Kit');
    await expect
      .poll(() => server.lists('Projects').at(-1)?.get('$filter'))
      .toContain("contains(name,'Kit')");
    await page.getByRole('option', { name: 'Kitchen' }).click();
    await expect.element(project).toHaveValue('Kitchen');
    await button('Save').click();
    await expect.element(status).toHaveTextContent('Saved');
    await button('Clear').click();
    await button('Save').click();
    await expect
      .poll(() => server.sent('PATCH').map(({ body }) => body))
      .toEqual([{ projectid: 'p2' }, { projectid: null }]);
  });

  it('is saved by Enter in a text field, and keeps what the lookup points at', async () => {
    await open('/task/t1');
    const project = page.getByRole('combobox', { name: 'Project Id' });
    await expect.element(project).toHaveValue('Garden');
    await textbox('Name').fill('Painting');
    await userEvent.keyboard('{Enter}');
    await expect.element(status).toHaveTextContent('Saved');
    expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ name: 'Painting' }]);
    await expect.element(project).toHaveValue('Garden');
  });

  it('is saved once by the button', async () => {
    await open('/task/t1');
    await textbox('Name').fill('Painting');
    await button('Save').click();
    await expect.element(status).toHaveTextContent('Saved');
    expect(server.sent('PATCH')).toHaveLength(1);
  });

  it('is not saved by Enter that chooses in a lookup', async () => {
    await open('/task/t1');
    const project = page.getByRole('combobox', { name: 'Project Id' });
    await project.fill('Kit');
    await expect.element(page.getByRole('option', { name: 'Kitchen' })).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.element(project).toHaveValue('Kitchen');
    expect(server.sent('PATCH')).toHaveLength(0);
  });

  it('offers in a lookup what the filter in the manifest lets through', async () => {
    const filter = 'budget ge {{record/hours}}';
    const { attributes } = testAppManifest.entities.Task;
    const project = attributes['Project Id'];
    const manifest = withTask({
      attributes: {
        ...attributes,
        'Project Id': { ...project, type: { ...Object(project.type), filter } },
      },
    });
    await open('/task/t1', 'Manager', manifest);
    const lastFilter = () => server.lists('Projects').at(-1)?.get('$filter');
    await page.getByRole('combobox', { name: 'Project Id' }).click();
    await expect.poll(lastFilter).toBe('budget ge 1');
    await textbox('Hours').fill('4');
    await page.getByRole('combobox', { name: 'Project Id' }).click();
    await expect.poll(lastFilter).toBe('budget ge 4');
  });

  it('shows what the server says at the field, and the rest above', async () => {
    const errors = [
      { Error: 'The name is taken', Code: 'taken', AttributeSchemaName: 'Name' },
      { Error: 'The month is closed', Code: 'closed' },
    ];
    refuse('PATCH', { status: 409, body: { errors } });
    await open('/task/t1');
    await textbox('Name').fill('Painting');
    await button('Save').click();
    await expect.element(alert).toHaveTextContent('The month is closed');
    await expect.element(page.getByText('The name is taken')).toBeVisible();
    await expect.element(textbox('Name')).toBeInvalid();
  });

  it('asks about unsaved changes, also when the browser goes back', async () => {
    await open('/task');
    await row('Task 10').getByRole('link').click();
    await textbox('Notes').fill('Blue');
    window.history.back();
    await expect.element(question.getByRole('heading')).toBeVisible();
    await expect.element(question).toHaveAccessibleName(/.+/);
    await question.getByRole('button', { name: 'Stay here' }).click();
    await isAt('/task/t10');
    await expect.element(textbox('Notes')).toHaveValue('Blue');
    window.history.back();
    await expect.element(question).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(question).not.toBeInTheDocument();
    await isAt('/task/t10');
    window.history.back();
    await question.getByRole('button', { name: /^Save/ }).click();
    await isAt('/task');
    expect(server.sent('PATCH')[0].body).toEqual({ notes: 'Blue' });
  });

  it('goes to the list without a question when it is deleted', async () => {
    await open('/task/t1');
    await textbox('Notes').fill('Blue');
    await button('Delete').first().click();
    await question.getByRole('button', { name: 'Delete' }).click();
    await isAt('/task');
    expect(server.sent('DELETE')).toHaveLength(1);
    await expect.element(question).not.toBeInTheDocument();
  });

  it('says that it is saved when a command of the manifest has saved it', async () => {
    await open('/task/t1');
    await button('Finish').click();
    await expect.element(status).toHaveTextContent('Saved');
    expect(server.sent('PATCH')[0].body).toEqual({ status: 1 });
    await expect.element(button('Finish')).not.toBeInTheDocument();
  });

  it('has the commands of the app', async () => {
    await open('/task/t1');
    await button('Add an hour').click();
    await expect.element(textbox('Hours')).toHaveValue('2');
  });

  it('starts with what the link says, and is shown when it is saved', async () => {
    await open('/task');
    await page.getByRole('link', { name: 'Quick task' }).click();
    await expect.element(textbox('Hours')).toHaveValue('1');
    await textbox('Name').fill('Sweep');
    await textbox('Budget').fill('5');
    await button('Save').click();
    await isAt('/task/created-13');
    await expect.element(status).toHaveTextContent('Saved');
    expect(server.sent('POST')[0].body).toMatchObject({ name: 'Sweep', status: 0, hours: 1 });
  });
});

describe('the board', () => {
  const open1 = page.getByRole('region', { name: 'Open' });
  const closed = page.getByRole('region', { name: 'Closed' });
  const move = () => page.getByLabelText('Status of Task 3').selectOptions('Closed');

  it('saves a card that is moved', async () => {
    await open('/board');
    await move();
    await expect.element(closed.getByRole('link', { name: 'Task 3' })).toBeVisible();
    await expect.poll(() => server.sent('PATCH')[0]?.body).toEqual({ status: 1 });
  });

  it('moves it back when the server says no', async () => {
    refuse('PATCH');
    await open('/board');
    await move();
    await expect.element(alert).toHaveTextContent('Task 3: You do not have access to do this');
    await expect.element(open1.getByRole('link', { name: 'Task 3' })).toBeVisible();
  });
});
