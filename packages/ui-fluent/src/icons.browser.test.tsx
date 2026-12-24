import { expect, it } from 'vitest';
import { render } from 'vitest-browser-react';

import { Icon } from './icons';

it('draws the bin with straight sides', async () => {
  const { container } = await render(<Icon name="delete" />);
  const paths = [...container.querySelectorAll('path')];
  const isDrawnAt = (x: number, y: number) =>
    paths.some((path) => {
      const point = path.ownerSVGElement?.createSVGPoint();
      return point && path.isPointInFill(Object.assign(point, { x, y }));
    });
  expect([6, 11, 16].map((y) => isDrawnAt(4.5, y))).toEqual([true, true, true]);
  expect([6, 11, 16].map((y) => isDrawnAt(14.5, y))).toEqual([true, true, true]);
});
