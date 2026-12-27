import type { Extensions } from '@eavfw/core';

/** Was a function in `scripts.preSave`, and one in `scripts.onInit`. */
export const rewritten: Extensions = {
  checks: {
    valueWhenWon: ({ stage, value }) =>
      stage === 2 && !value ? 'Fill in the value of a deal you have won' : null,
  },
  scripts: {
    beginAsNew: (record) => {
      if (record.values.stage == null) record.setValue('stage', 0);
    },
  },
};
