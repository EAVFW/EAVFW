import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

async function lineBelow(disabledHint: string | null): Promise<string> {
  const { getByRole, unmount } = await render(
    <TestRoot>
      <fluentKit.Tabs
        idBase="post"
        label="Bog"
        items={[{ key: 'loans', title: 'Udlån', errorHint: null, disabledHint }]}
        selectedKey="loans"
        onSelect={vi.fn()}
      />
    </TestRoot>,
  );
  const tab = getByRole('tab').element();
  const { backgroundColor } = getComputedStyle(tab, '::after');
  await unmount();
  return backgroundColor;
}

it("greys the selected tab's line while it is locked", async () => {
  const { colorCompoundBrandStroke, colorNeutralForegroundDisabled } = referencePageTheme;
  expect(await lineBelow(null)).toBe(toRgb(colorCompoundBrandStroke));
  expect(await lineBelow('Kan åbnes, når posten er gemt')).toBe(
    toRgb(colorNeutralForegroundDisabled),
  );
});

function toRgb(colour: string): string {
  const element = document.body.appendChild(document.createElement('span'));
  element.style.color = colour;
  const { color } = getComputedStyle(element);
  element.remove();
  return color;
}
