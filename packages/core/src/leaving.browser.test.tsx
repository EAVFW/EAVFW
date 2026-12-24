import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { button, isAt, open, server, textbox } from './testPage';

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
    await expect.element(page.getByRole('alert')).toHaveTextContent('The server could not do this');
  });
});
