import { describe, it } from 'vitest';

import { checksOf, parts } from './checks';
import { runCheck } from './checks/stage';
import type { DescribeKit } from './types';

export const describeKit: DescribeKit = (subject) => {
  describe(`contract: ${subject.kit.name}`, () => {
    describe.each(parts)('%s', (part) => {
      it.each(checksOf(part))('$name', (check) => runCheck(subject, part, check));
    });
  });
};
