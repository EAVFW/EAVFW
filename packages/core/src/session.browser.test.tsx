import { htmlKit } from '@eavfw/kit-contract';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { EavProvider } from './EavProvider';
import type { Navigation } from './navigation';
import { classicPreset } from './preset';
import { usePageContent, useSessionState } from './useSession';
import { testManifest } from './model/testManifest';

const navigation: Navigation = {
  homeUrl: '/',
  areaUrl: (area) => `/${area}`,
  listUrl: (entity) => `/${entity}`,
  recordUrl: (entity, id) => `/${entity}/${id}`,
  createUrl: (entity) => `/${entity}/new`,
  navigate: vi.fn(),
  back: vi.fn(),
  getParam: () => null,
  setParam: vi.fn(),
  guard: () => vi.fn(),
};

it('hands every render of the page to the frame, without drawing an empty frame between', async () => {
  const seen: Array<string | undefined> = [];
  const pageRendered = vi.fn();

  function Frame({ children }: { children: ReactNode }) {
    const { page } = useSessionState();
    seen.push(page?.entityName ?? undefined);
    return (
      <>
        <output>{page?.entityName ?? 'none'}</output>
        {children}
      </>
    );
  }
  function Page() {
    const [count, setCount] = useState(1);
    pageRendered();
    usePageContent({
      entityName: `page ${count}`,
      recordId: null,
      viewName: null,
      commands: [],
      header: null,
      messages: null,
      contentFillsHeight: false,
      isBusy: false,
      unsaved: null,
    });
    return <button onClick={() => setCount(count + 1)}>Next</button>;
  }
  const app = (page: JSX.Element | null) => (
    <EavProvider
      manifest={testManifest}
      kit={htmlKit}
      preset={classicPreset}
      navigation={navigation}
      appName="DefaultApp"
      user={null}
      logo={null}
    >
      <Frame>{page}</Frame>
    </EavProvider>
  );
  const screen = await render(app(<Page />));
  await expect.element(screen.getByRole('status')).toHaveTextContent('page 1');
  await screen.getByRole('button').click();
  await expect.element(screen.getByRole('status')).toHaveTextContent('page 2');
  expect(seen).toEqual([undefined, 'page 1', 'page 2']);
  expect(pageRendered).toHaveBeenCalledTimes(2);

  await screen.rerender(app(null));
  await expect.element(screen.getByRole('status')).toHaveTextContent('none');
});
