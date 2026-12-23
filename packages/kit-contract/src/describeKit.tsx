import { describe, it } from 'vitest';

import type { DescribeKit } from './types';

export const describeKit: DescribeKit = ({ kit }) => {
  describe(`contract: ${kit.name}`, () => {
    it.todo('draws every fixture and does what the contract says');
  });
};
