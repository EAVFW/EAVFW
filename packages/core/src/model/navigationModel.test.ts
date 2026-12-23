import { describe, expect, it } from 'vitest';

import { buildNavigation } from './navigationModel';
import { danishModel } from './testManifest';

describe('buildNavigation', () => {
  it('builds navigation from the sitemap', () => {
    expect(buildNavigation(danishModel, 'DefaultApp')).toEqual([
      { title: 'Security', items: [{ entityName: 'permission', title: 'Rettigheder' }] },
    ]);
  });
});
