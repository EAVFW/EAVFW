import { expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { getFixture } from '@eavfw/kit-contract';

import '../styles.css';
import { KitRoot, shadcnKit } from '.';

/** The kind of reset many apps still have in their global styles. */
const APP_RESET = `div, form, h1, h2, header, label, li, nav, p, section, span, table, tbody, td,
  textarea, th, thead, tr, ul { border: 0; margin: 0; padding: 0; }`;

const getLooks = () =>
  [...document.querySelectorAll('.eavfw-shadcn *')].map((element) => {
    const { borderWidth, borderStyle, borderColor, margin, padding } = getComputedStyle(element);
    const name = `${element.tagName} ${element.className}`;
    return [name, borderWidth, borderStyle, borderColor, margin, padding].join(' | ');
  });

it.each([
  ['Frame', 'Post'],
  ['Frame', 'Liste'],
] as const)(
  'draws %s, %s the same in an app that resets borders and margins',
  async (part, name) => {
    await render(
      <KitRoot theme="light">
        {getFixture(part, name).render(shadcnKit, () => () => undefined)}
      </KitRoot>,
    );
    const looks = getLooks();
    expect(looks.some((look) => look.startsWith('TEXTAREA') || look.startsWith('TABLE'))).toBe(
      true,
    );
    const style = document.createElement('style');
    style.textContent = APP_RESET;
    document.head.append(style);
    try {
      expect(getLooks()).toEqual(looks);
    } finally {
      style.remove();
    }
  },
);
