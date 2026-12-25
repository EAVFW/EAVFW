import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { useRecordForm, useRecordList } from '@eavfw/core';

import { testAppManifest, withEntities } from '../../packages/core/src/testAppManifest';
import { openOwnUi } from '../../packages/core/src/testOwnUi';
import { server } from '../../packages/core/src/testPage';
import { makeManifest } from './manifest';

const fieldsOf = ({ tabs }: ReturnType<typeof useRecordForm>) =>
  tabs.flatMap(({ columns }) =>
    columns.flatMap(({ sections }) => sections.flatMap(({ fields }) => fields)),
  );

function Projects() {
  const list = useRecordList({ entityName: 'project' });
  const form = useRecordForm({ entityName: 'project', recordId: 'p1' });
  return (
    <>
      <p>{list.columns.map(({ label }) => label).join()}</p>
      <p>{list.records.map(({ name }) => name).join()}</p>
      <output>
        {fieldsOf(form).map(({ label, logicalName }) => `${label}: ${form.values[logicalName]}`)}
      </output>
    </>
  );
}

it('shows an entity that the manifest of the server has no view and no form for', async () => {
  const { attributes } = testAppManifest.entities.Project;
  const Size = { logicalName: 'size', schemaName: 'Size', displayName: 'Size', type: 'integer' };
  const json = withEntities({
    Project: { views: undefined, forms: undefined, attributes: { ...attributes, Size } },
  });
  await openOwnUi(<Projects />, makeManifest(JSON.parse(JSON.stringify(json))));
  await expect.element(page.getByRole('status')).toHaveTextContent(/^Name: Garden$/);
  await expect.element(page.getByText('Garden,House')).toBeVisible();
  await expect.element(page.getByText('Name', { exact: true })).toBeVisible();
  expect(server.lists('Projects').at(-1)?.get('$orderby')).toBe('name asc');
});
