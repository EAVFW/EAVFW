import { useState } from 'react';
import type { EntityDefinition } from '@eavfw/manifest';
import { DefaultButton } from '@fluentui/react';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { useCommand } from '../../core/src';
import type { Extensions } from '../../core/src';
import { testAppManifest, withTask } from '../../core/src/testAppManifest';
import { button, server, textbox } from '../../core/src/testPage';
import { loadAdapter, openApp } from './testAdapter';
import type { OldApps } from './testAdapter';

const { forms, views } = testAppManifest.entities.Task;
const main = { ...forms?.Main, columns: { ...forms?.Main.columns } };
const ribbon = { Approve: {} };

const manifest = withTask({
  forms: {
    Main: {
      ...main,
      ribbon,
      layout: { tabs: { ...main.layout?.tabs, MAP: { title: 'Map', control: 'Old' } } },
      columns: {
        ...main.columns,
        Hours: { tab: 'GENERAL', column: 'FIRST', section: 'A', control: 'Old' },
      },
    },
  } as unknown as EntityDefinition['forms'],
  views: { All: { ...views?.All, columns: { Name: {}, Hours: { control: 'Old' } } } } as never,
});

/** What the start files of an app register, written for `@eavfw/apps`. */
function register(apps: OldApps) {
  const { useAppInfo, useModelDrivenApp, useRibbon } = apps;

  function Approve({ name }: { name: string }) {
    const { registerButton, canSave, events } = useRibbon();
    const { currentAppName, currentEntityName, currentRecordId } = useAppInfo();
    const [isOpen, setIsOpen] = useState(false);
    const onClick = () => setIsOpen(true);
    registerButton({ key: name, text: 'Approve', disabled: canSave, onClick }, [canSave]);
    return isOpen ? (
      <p>
        {`${currentAppName}/${currentEntityName}/${currentRecordId}`}
        <DefaultButton text="Save it" onClick={() => events.emit('onSave')} />
      </p>
    ) : null;
  }
  apps.RegistereRibbonButton('Approve', ({ key }) => <Approve key={key} name={key} />);

  apps.RegisterControl('Old', function Old(props) {
    const { value, onChange } = props as { value?: number; onChange?: (next: number) => void };
    const { locale } = useModelDrivenApp();
    return (
      <DefaultButton
        text={`${String(value ?? 'nothing')} in ${locale}`}
        onClick={() => onChange?.(Number(value) + 1)}
      />
    );
  });
}

const adaptRegistrations = await loadAdapter(register);

const open = (start: string, ours?: Extensions) =>
  openApp(start, manifest, adaptRegistrations(), ours);

it('puts an old command in the command bar, with the hooks it was written for', async () => {
  await open('/task/t1');
  await button('Approve').click();
  await expect.element(page.getByText('DefaultApp/task/t1')).toBeVisible();
  await textbox('Notes').fill('Changed');
  await expect.element(button('Approve')).toHaveAttribute('aria-disabled', 'true');
  await button('Save it').click();
  await expect.poll(() => server.sent('PATCH')[0]?.body).toEqual({ notes: 'Changed' });
});

it('draws an old control in a field, a list and a tab', async () => {
  const { unmount } = await open('/task/t2');
  await button('2 in 1033').click();
  await expect.element(button('3 in 1033')).toBeVisible();
  await page.getByRole('tab', { name: 'Map' }).click();
  await expect.element(button('nothing in 1033')).toBeVisible();
  await unmount();
  await open('/task');
  await expect.element(button('3 in 1033')).toBeVisible();
});

it('lets the app replace one name at a time', async () => {
  function Approve() {
    useCommand({ key: 'Approve', label: 'Approve all', onRun: () => undefined });
    return null;
  }
  await open('/task/t1', { commands: { Approve } });
  await expect.element(button('Approve all')).toBeVisible();
  await expect.element(button('Approve')).not.toBeInTheDocument();
});
