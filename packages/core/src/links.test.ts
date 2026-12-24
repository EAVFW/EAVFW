import { expect, it } from 'vitest';

import { isPlainClick } from './links';

const none = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

it('leaves modified and middle clicks to the browser', () => {
  expect(isPlainClick(none)).toBe(true);
  expect(isPlainClick({ ...none, button: 1 })).toBe(false);
  expect(isPlainClick({ ...none, ctrlKey: true })).toBe(false);
});
