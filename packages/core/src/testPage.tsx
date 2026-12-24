import { htmlKit, HtmlRoot } from '@eavfw/kit-contract';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { classicPreset, modernPreset } from './preset';
import { TestApp, TestServer } from './testApp';
import type { TestAppProps } from './testApp';
import { testAppManifest, testRecords } from './testAppManifest';

export const server = new TestServer();

beforeEach(() => {
  server.reset({
    Projects: [testRecords.project('p1', 'Garden'), testRecords.project('p2', 'House')],
    Tasks: [1, 2, 3].map(testRecords.task),
  });
  vi.stubGlobal('fetch', server.fetch);
});
afterEach(() => vi.unstubAllGlobals());

/** The test app in plain HTML, with the classic preset. */
export const open = (start: string, props: Partial<TestAppProps> = {}) =>
  render(
    <HtmlRoot>
      <TestApp
        start={start}
        kit={htmlKit}
        preset={classicPreset}
        manifest={testAppManifest}
        logo={null}
        renderAddress={(address) => <output data-testid="address">{address}</output>}
        {...props}
      />
    </HtmlRoot>,
  );

/** For what must be the same in both. */
export const PRESETS = [
  ['classic', classicPreset],
  ['modern', modernPreset],
] as const;

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const button = (name: string) => page.getByRole('button', { name, exact: true });
export const textbox = (name: string) => page.getByRole('textbox', { name });
export const dialog = (name: string) => page.getByRole('dialog', { name });
export const tab = (name: string) => page.getByRole('tab', { name });
export const navigationLink = (name: string) =>
  page.getByRole('navigation').getByRole('link', { name, exact: true });
export const row = (name: string) => page.getByRole('row').filter({ hasText: name });
export const isAt = (address: string) =>
  expect.element(page.getByTestId('address')).toHaveTextContent(new RegExp(`^${escape(address)}$`));
