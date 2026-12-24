import { afterEach, beforeEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../styles.css';
import { KitRoot, shadcnKit } from '.';

const appStyle = document.createElement('style');
appStyle.textContent = 'a { color: rgb(255, 0, 0); text-decoration: underline; }';

beforeEach(() => document.head.append(appStyle));
afterEach(() => appStyle.remove());

it('keeps its own look on links when the app styles every link', async () => {
  await render(
    <KitRoot theme="light">
      <shadcnKit.TopBar
        size="wide"
        title="Library"
        titleHref="#home"
        navigationToggle={null}
        user={{ name: 'Test User', detail: null, fullName: null, roles: [], signOutHref: '#out' }}
        texts={{
          titleHint: 'Home',
          openProfile: 'Open profile',
          profileTitle: 'Profile',
          signOut: 'Sign out',
          close: 'Close',
        }}
        onNavigate={() => undefined}
      />
    </KitRoot>,
  );
  await page.getByRole('button', { name: 'Open profile' }).click();
  for (const name of ['Library', 'Sign out']) {
    const link = page.getByRole('link', { name, includeHidden: true });
    await expect.element(link).toHaveStyle({ textDecorationLine: 'none' });
    await expect.element(link).not.toHaveStyle({ color: 'rgb(255, 0, 0)' });
  }
});
