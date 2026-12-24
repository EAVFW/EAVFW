import { useState } from 'react';
import type { ReactNode } from 'react';
import { EAVClientProvider } from '@eavfw/manifest';
import { SWRConfig } from 'swr';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import {
  classicPreset,
  CommandScope,
  EavProvider,
  useCommand,
  useCommandScope,
  useNavigation,
  useRecordForm,
  useRecordList,
} from './index';
import type { FieldModel, Navigation } from './index';
import { testAppManifest } from './testAppManifest';
import { button, row, server } from './testPage';

/** The shortest that works for a page that shows one thing. */
const navigation: Navigation = {
  homeUrl: '#',
  areaUrl: (area) => `#area/${area}`,
  listUrl: (entity) => `#${entity}`,
  recordUrl: (entity, id) => `#${entity}/${id}`,
  createUrl: (entity) => `#${entity}/new`,
  navigate: vi.fn(),
  back: vi.fn(),
  getParam: () => null,
  setParam: vi.fn(),
  guard: () => () => undefined,
};

/** A list, drawn with nothing from a kit. */
function MyTasks({ onOpen }: { onOpen: (id: string) => void }) {
  const list = useRecordList({ entityName: 'task' });
  const { recordUrl } = useNavigation();
  const scope = useCommandScope({ standard: [], ribbon: { archive: {} } });
  return (
    <CommandScope scope={scope}>
      {scope.commands.map(({ key, label, onRun }) => (
        <button key={key} onClick={() => onRun?.()}>
          {label}
        </button>
      ))}
      <table>
        <tbody>
          {list.records.map((record) => (
            <tr key={record.id}>
              {list.columns.map(({ key, field }) => (
                <td
                  key={key}
                  onClick={() => onOpen(record.id)}
                  title={recordUrl('task', record.id)}
                >
                  {String(record[field.logicalName] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </CommandScope>
  );
}

/** A form, with the checks and the rules of the manifest. */
function MyTask({ id }: { id: string }) {
  const form = useRecordForm({ entityName: 'task', recordId: id });
  const draw = (field: FieldModel) => (
    <label key={field.key}>
      {field.label}
      <input
        value={String(form.values[field.logicalName] ?? '')}
        onChange={(event) => form.setValue(field, event.target.value)}
      />
      {form.errors.fields[field.logicalName]}
    </label>
  );
  const sections = form.tabs.flatMap(({ columns }) => columns.flatMap((c) => c.sections));
  return (
    <>
      {sections.flatMap(({ fields }) => fields.filter(({ kind }) => kind === 'text').map(draw))}
      <button onClick={() => void form.save()}>Save</button>
    </>
  );
}

function MyApp() {
  const [id, setId] = useState<string | null>(null);
  return id ? <MyTask id={id} /> : <MyTasks onOpen={setId} />;
}

function Archive() {
  const [isDone, setIsDone] = useState(false);
  useCommand({
    key: 'archive',
    label: isDone ? 'Archived' : 'Archive',
    onRun: () => setIsDone(true),
  });
  return null;
}

const show = (children: ReactNode) =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <EAVClientProvider baseUrl="/api">
        <EavProvider
          manifest={testAppManifest}
          preset={classicPreset}
          navigation={navigation}
          appName="DefaultApp"
          user={{ name: 'Test User', email: null, roles: ['Editor'] }}
          extensions={{ commands: { archive: Archive } }}
        >
          {children}
        </EavProvider>
      </EAVClientProvider>
    </SWRConfig>,
  );

it('gives a page without a kit the records, the checks and the save', async () => {
  await show(<MyApp />);
  await row('Task 1').getByText('Task 1').click();
  const name = page.getByRole('textbox', { name: 'Name' });
  await name.fill('');
  await button('Save').click();
  await expect.element(page.getByText('Fill in this field')).toBeVisible();
  expect(server.sent('PATCH')).toHaveLength(0);
  await name.fill('Painting');
  await button('Save').click();
  await expect.poll(() => server.sent('PATCH')[0]?.body).toEqual({ name: 'Painting' });
});

it("gives it the app's own commands", async () => {
  await show(<MyApp />);
  await button('Archive').click();
  await expect.element(button('Archived')).toBeVisible();
});
