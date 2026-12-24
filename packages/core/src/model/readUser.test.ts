import { expect, it } from 'vitest';

import { readUser } from './readUser';

it('reads one or several of each claim', () => {
  const claims = { sub: 'u1', name: 'Ann', fullname: 'Ann Oak', email: 'ann@app.test' };
  const ann = { id: 'u1', name: 'Ann', fullName: 'Ann Oak', email: 'ann@app.test' };
  expect(readUser({ ...claims, role: 'Editor' })).toEqual({ ...ann, roles: ['Editor'] });
  const several = {
    ...claims,
    email: ['ann@app.test', 'oak@app.test'],
    role: ['Editor', 'Reader'],
  };
  expect(readUser(several)).toEqual({ ...ann, roles: ['Editor', 'Reader'] });
});

it('needs no more than who it is', () => {
  expect(readUser({ sub: 'u1' })).toEqual({ id: 'u1', name: '', email: null, roles: [] });
});

it.each([undefined, null, '', '<html>', {}, { error: 'Not Authenticated' }])(
  'gives nobody for %j',
  (answer) => expect(readUser(answer)).toBeNull(),
);
