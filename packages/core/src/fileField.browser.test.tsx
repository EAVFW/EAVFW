import type { ManifestDefinition } from '@eavfw/manifest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { wait } from './data/timers';
import { testAppManifest } from './testAppManifest';
import { makeHold } from './testHold';
import { button, open, server } from './testPage';

const { Task } = testAppManifest.entities;
const place = { tab: 'GENERAL', column: 'FIRST', section: 'A' };
const Drawing = { logicalName: 'drawing', displayName: 'Drawing', type: 'binary' };

const manifest = {
  ...testAppManifest,
  entities: {
    ...testAppManifest.entities,
    Task: {
      ...Task,
      attributes: { ...Task.attributes, Drawing },
      forms: { Main: { ...Task.forms?.Main, columns: { Name: place, Drawing: place } } },
    },
  },
} as unknown as ManifestDefinition;

afterEach(() => {
  vi.restoreAllMocks();
});

/** Reading `large.txt` takes until it is let go. */
function holdLargeFile() {
  const { isOver, release } = makeHold();
  const read = FileReader.prototype.readAsDataURL;
  vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (
    this: FileReader,
    file: Blob,
  ) {
    const isLarge = file instanceof File && file.name === 'large.txt';
    void (isLarge ? isOver : Promise.resolve()).then(() => read.call(this, file));
  });
  return release;
}

/** By hand, as `userEvent.upload` reads the file with a `FileReader` too. */
async function pick(name: string): Promise<void> {
  const control = page.getByLabelText('Drawing');
  await expect.element(control).toBeInTheDocument();
  const input = control.element() as HTMLInputElement;
  const picked = new DataTransfer();
  picked.items.add(new File([name], name));
  input.files = picked.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('a file on the record', () => {
  it('is the last one picked, also when an earlier one takes longer to read', async () => {
    const release = holdLargeFile();
    await open('/task/t1', { manifest });
    await pick('large.txt');
    await pick('small.txt');
    await expect.element(page.getByText('small.txt')).toBeVisible();
    release();
    // What is still on its way comes, if anything does.
    await wait(100);
    await button('Save').click();
    await expect.poll(() => server.sent('PATCH')[0]?.body).toEqual({ drawing: btoa('small.txt') });
  });
});
