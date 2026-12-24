import { useState } from 'react';
import type { EntityDefinition } from '@eavfw/manifest';
import { FluentRoot, fluentKit } from '@eavfw/ui-fluent';
import { DefaultButton } from '@fluentui/react';
import { webLightTheme } from '@fluentui/react-components';
import { beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { mergeExtensions, useCommand } from '../../core/src';
import type { Extensions } from '../../core/src';
import { classicPreset } from '../../core/src/preset';
import { TestApp } from '../../core/src/testApp';
import { testAppManifest, withTask } from '../../core/src/testAppManifest';
import { button, server, textbox } from '../../core/src/testPage';

type Apps = typeof import('@eavfw/apps');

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
function register(apps: Apps) {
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

async function loadAdapter() {
  // In place before the packages are imported, as Next puts them there when it builds an app.
  Object.assign(process, { browser: true });
  Object.assign(globalThis, { global: globalThis });
  const apps = await import('@eavfw/apps');
  Object.assign(globalThis, { require: () => apps });
  register(apps);
  return import('./index');
}

// The packages take long to load, and that time is not a test's.
beforeAll(async () => {
  await loadAdapter();
}, 60_000);

async function open(start: string, ours: Extensions = {}) {
  const { adaptRegistrations } = await loadAdapter();
  return render(
    <FluentRoot theme={webLightTheme} topBarTheme={webLightTheme}>
      <TestApp
        start={start}
        kit={fluentKit}
        preset={classicPreset}
        manifest={manifest}
        logo={null}
        extensions={mergeExtensions(adaptRegistrations(), ours)}
        renderAddress={() => null}
      />
    </FluentRoot>,
  );
}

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
