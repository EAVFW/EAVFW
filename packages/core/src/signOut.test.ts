import { expect, it } from 'vitest';

import { toSignOutHref } from './signOut';

it('keeps the whole address when it comes back', () => {
  expect(toSignOutHref('https://app.test/a?b=1&c=2')).toBe(
    '/.auth/logout?post_logout_redirect_uri=https%3A%2F%2Fapp.test%2Fa%3Fb%3D1%26c%3D2',
  );
});
