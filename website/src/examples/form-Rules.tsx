import type { Extensions } from '@eavfw/core';

export const extensions: Extensions = {
  /** `@isWeekend(formvalue('closedate'))` in the manifest. */
  functions: {
    isWeekend: ([date]) => {
      if (typeof date !== 'string') return false;
      return [0, 6].includes(new Date(date).getUTCDay());
    },
  },
  /** `"scripts": { "preSave": "wonNeedsValue" }` on the form. */
  checks: {
    wonNeedsValue: ({ stage, value }) =>
      stage === 2 && !value ? 'A deal that is won needs a value.' : null,
  },
};
