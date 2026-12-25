import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { makeHold } from './testHold';
import { button, isAt, navigationLink, open, PRESETS, server, textbox } from './testPage';

const question = page.getByRole('alertdialog');
const saveAndClose = async () => {
  await button('More ways to save').click();
  await page.getByRole('menuitem', { name: 'Save and Close' }).click();
};
const bodies = (method: string) => server.sent(method).map(({ body }) => body);
const canSave = () => expect.element(button('Save')).not.toHaveAttribute('aria-disabled', 'true');

/** The first request of the kind reaches the tables when it is released. */
const holdFirst = (method: string) => {
  const { isOver, release } = makeHold();
  server.override = (request) => {
    if (request.method !== method || server.sent(method).length > 1) return undefined;
    return isOver.then(() => server.answer(request));
  };
  const isAsked = () => expect.poll(() => server.sent(method).length).toBe(1);
  return { release, isAsked };
};

describe.each(PRESETS)('while a record is being saved with the %s preset', (_, preset) => {
  it('keeps what is typed in a new record, and saves it as a change', async () => {
    const { release, isAsked } = holdFirst('POST');
    await open('/task/new?budget=1', { preset });
    await textbox('Name').fill('Paint');
    await button('Save').click();
    await isAsked();
    await textbox('Notes').fill('Bring a ladder');
    release();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
    await isAt('/task/new?budget=1');
    await expect.element(textbox('Name')).toHaveValue('Paint');
    await expect.element(textbox('Notes')).toHaveValue('Bring a ladder');
    await canSave();

    await button('Save').click();
    await isAt('/task/created-4');
    await expect.element(textbox('Notes')).toHaveValue('Bring a ladder');
    expect(bodies('POST')).toEqual([{ name: 'Paint', budget: 1 }]);
    expect(bodies('PATCH')).toEqual([{ notes: 'Bring a ladder' }]);
  });

  it('keeps the page open for what is typed after Save and Close', async () => {
    const { release, isAsked } = holdFirst('PATCH');
    await open('/task', { preset });
    await page.getByRole('link', { name: 'Task 1' }).click();
    await textbox('Name').fill('Renamed');
    await saveAndClose();
    await isAsked();
    await textbox('Notes').fill('Bring a ladder');
    release();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
    await isAt('/task/t1');
    await expect.element(textbox('Notes')).toHaveValue('Bring a ladder');

    await button('Save').click();
    await expect
      .poll(() => bodies('PATCH'))
      .toEqual([{ name: 'Renamed' }, { notes: 'Bring a ladder' }]);
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
    await isAt('/task/t1');
  });

  it('takes changing a value back for a change', async () => {
    const { release, isAsked } = holdFirst('PATCH');
    await open('/task/t1', { preset });
    await textbox('Name').fill('Renamed');
    await button('Save').click();
    await isAsked();
    await textbox('Name').fill('Task 1');
    release();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    await button('Save').click();
    await expect.poll(() => bodies('PATCH')).toEqual([{ name: 'Renamed' }, { name: 'Task 1' }]);
  });

  it('creates one record when the user goes on at the same time', async () => {
    const { release, isAsked } = holdFirst('POST');
    await open('/task/new?budget=1', { preset });
    await textbox('Name').fill('Paint');
    await button('Save').click();
    await isAsked();
    await navigationLink('Projects').click();
    await question.getByRole('button', { name: 'Save and continue' }).click();
    release();
    await isAt('/project');
    await expect.element(question).not.toBeInTheDocument();
    expect(bodies('POST')).toEqual([{ name: 'Paint', budget: 1 }]);
    expect(bodies('PATCH')).toEqual([]);
  });

  it('asks again before it leaves something typed after the save began', async () => {
    const { release, isAsked } = holdFirst('POST');
    await open('/task/new?budget=1', { preset });
    await textbox('Name').fill('Paint');
    await button('Save').click();
    await isAsked();
    await textbox('Notes').fill('Bring a ladder');
    await navigationLink('Projects').click();
    const goOn = question.getByRole('button', { name: 'Save and continue' });
    await goOn.click();
    await expect.element(goOn).toHaveAttribute('aria-busy', 'true');
    release();
    await expect.element(goOn).not.toHaveAttribute('aria-busy', 'true');
    await isAt('/task/new?budget=1');
    await goOn.click();
    await isAt('/project');
    expect(bodies('POST')).toEqual([{ name: 'Paint', budget: 1 }]);
    expect(bodies('PATCH')).toEqual([{ notes: 'Bring a ladder' }]);
  });

  it('takes the question away when the save makes it needless', async () => {
    const { release, isAsked } = holdFirst('PATCH');
    await open('/task/t1', { preset });
    await textbox('Name').fill('Renamed');
    await button('Save').click();
    await isAsked();
    await navigationLink('Projects').click();
    await expect.element(question).toBeVisible();
    release();
    await expect.element(question).not.toBeInTheDocument();
    await isAt('/task/t1');
    await expect.element(textbox('Name')).toHaveValue('Renamed');
  });
});

describe.each(PRESETS)('after a save with the %s preset', (_, preset) => {
  it('shows what was saved, also when the record cannot be fetched again', async () => {
    const { isOver, release } = makeHold();
    server.override = ({ method, url }) =>
      method === 'GET' && url.pathname.endsWith('/t1') && server.sent('PATCH').length > 0
        ? isOver.then(() => ({ status: 503 }))
        : undefined;
    await open('/task/t1', { preset });
    await textbox('Name').fill('Renamed');
    await button('Save').click();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
    const fetched = () => server.requests.filter(({ url }) => url.pathname.endsWith('/t1'));
    await expect.poll(() => fetched().at(-1)?.method).toBe('GET');
    await expect.element(textbox('Name')).toHaveValue('Renamed');

    release();
    await isOver;
    await textbox('Notes').fill('Bring a ladder');
    await button('Save').click();
    await expect.poll(() => fetched().filter(({ method }) => method === 'GET').length).toBe(3);
    expect(bodies('PATCH')).toEqual([{ name: 'Renamed' }, { notes: 'Bring a ladder' }]);
    await expect.element(textbox('Name')).toHaveValue('Renamed');
    await expect.element(textbox('Notes')).toHaveValue('Bring a ladder');
    await expect.element(page.getByRole('heading', { name: 'Renamed' })).toBeVisible();
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
  });

  it('says so until the message is closed or the next save begins', async () => {
    const saved = page.getByText('Saved', { exact: true });
    await open('/task/new?budget=1', { preset });
    await textbox('Name').fill('Paint');
    await button('Save').click();
    await isAt('/task/created-4');
    await expect.element(saved).toBeVisible();
    await textbox('Notes').fill('Bring a ladder');
    await expect.element(saved).toBeVisible();

    const { release, isAsked } = holdFirst('PATCH');
    await button('Save').click();
    await isAsked();
    await expect.element(saved).not.toBeInTheDocument();
    release();
    await expect.element(saved).toBeVisible();
    await textbox('Notes').fill('Bring two');
    await expect.element(saved).toBeVisible();
    await button('Close').click();
    await expect.element(saved).not.toBeInTheDocument();
  });

  it('keeps what is typed while the address follows a new record', async () => {
    await open('/task/new?budget=1', { preset });
    await textbox('Name').fill('Paint');
    const notes = textbox('Notes').element();
    await button('Save').click();
    await isAt('/task/created-4');
    expect(textbox('Notes').element()).toBe(notes);
  });

  it('starts an empty record with New, also when the last one was created on the same page', async () => {
    const { release, isAsked } = holdFirst('POST');
    await open('/task/new?budget=1', { preset });
    await textbox('Name').fill('Paint');
    await button('Save').click();
    await isAsked();
    await textbox('Notes').fill('x');
    release();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();

    await button('New').click();
    await question.getByRole('button', { name: 'Save and continue' }).click();
    await expect.element(textbox('Name')).toHaveValue('');
    await textbox('Name').fill('Second');
    await button('Save').click();
    await isAt('/task/created-5');
    expect(bodies('POST')).toEqual([
      { name: 'Paint', budget: 1 },
      { name: 'Second', budget: 1 },
    ]);
    expect(bodies('PATCH')).toEqual([{ notes: 'x' }]);
  });

  it('asks before New drops what is typed', async () => {
    await open('/task/new', { preset });
    await textbox('Name').fill('Paint');
    await button('New').click();
    await question.getByRole('button', { name: 'Stay here' }).click();
    await expect.element(textbox('Name')).toHaveValue('Paint');
    await button('New').click();
    await question.getByRole('button', { name: 'Leave page' }).click();
    await expect.element(textbox('Name')).toHaveValue('');
    expect(server.sent('POST')).toEqual([]);
  });

  it('says at the field when a number cannot be read, and sends nothing', async () => {
    await open('/task/t1', { preset });
    await textbox('Hours').fill('12a');
    await button('Save').click();
    await expect.element(textbox('Hours')).toHaveAttribute('aria-invalid', 'true');
    await expect.element(page.getByText('Enter a number')).toBeVisible();
    await expect.element(textbox('Hours')).toHaveValue('12a');
    expect(server.sent('PATCH')).toEqual([]);
  });
});
