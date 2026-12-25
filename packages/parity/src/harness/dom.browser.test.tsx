import { afterEach, expect, it, vi } from 'vitest';

import { click, findAll } from './dom';

afterEach(() => document.body.replaceChildren());

it('clicks a button once that is drawn anew just as it is clicked', async () => {
  const onClick = vi.fn();
  const draw = () => {
    const button = document.createElement('button');
    button.textContent = 'Save';
    button.onclick = onClick;
    document.body.replaceChildren(button);
  };
  draw();
  const observer = new MutationObserver(() => {
    observer.disconnect();
    draw();
  });
  observer.observe(document.body, { attributes: true, subtree: true });
  await click('Save', () => findAll('button')[0]);
  expect(onClick).toHaveBeenCalledOnce();
  expect(findAll('[data-testid]')).toEqual([]);
});
