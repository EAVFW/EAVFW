import { describe, expect, it } from 'vitest';

import { isAllowed } from './roles';

const admin = { roles: ['Admin', 'Reader'] };

describe('isAllowed', () => {
  it('lets everyone in without a rule', () => {
    expect(isAllowed(undefined, null)).toBe(true);
  });

  it('asks for one of the allowed roles', () => {
    expect(isAllowed({ allowed: ['Admin'] }, admin)).toBe(true);
    expect(isAllowed({ allowed: ['Owner'] }, admin)).toBe(false);
    expect(isAllowed({ allowed: ['Admin'] }, null)).toBe(false);
  });

  it('lets nobody in when the rule names no roles', () => {
    expect(isAllowed({}, admin)).toBe(false);
    expect(isAllowed({ allowed: [] }, admin)).toBe(false);
  });
});
