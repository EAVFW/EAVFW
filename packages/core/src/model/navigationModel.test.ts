import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { EntityModel } from './EntityModel';
import { buildNavigation } from './navigationModel';
import type { SitemapOptions } from './navigationModel';
import { danishModel } from './testManifest';

const entity = (name: string, sitemap: object) => ({
  logicalName: name.toLowerCase(),
  displayName: name,
  pluralName: `${name}s`,
  attributes: {},
  sitemap,
});

const at = (area: string, group: string, order: number, rest: object = {}) => ({
  app: 'Main',
  area,
  group,
  order,
  ...rest,
});

const modelOf = (...entities: Array<ReturnType<typeof entity>>) =>
  new EntityModel(
    {
      apps: { Main: { sitemap: { groups: { Daily: { title: 'Every day' } } } } },
      entities: Object.fromEntries(entities.map((e) => [e.displayName, e])),
    } as unknown as ManifestDefinition,
    '1033',
  );

const nobody = { roles: [] };

describe('buildNavigation', () => {
  it('uses the localized plural name', () => {
    expect(buildNavigation(danishModel, { user: nobody })).toEqual({
      areas: ['Administration'],
      area: 'Administration',
      groups: [
        {
          key: 'Security',
          title: 'Security',
          items: [
            {
              key: 'permission.main',
              entityName: 'permission',
              viewName: null,
              title: 'Rettigheder',
            },
          ],
        },
      ],
    });
  });

  it('takes the title of an item from its place, then from the entity', () => {
    const locale = { '1033': { displayName: 'Fleet' } };
    const model = modelOf(
      entity('Car', {
        named: at('Work', 'A', 1, { locale, title: 'My cars' }),
        plural: at('Work', 'A', 2, { locale: { '1033': { pluralName: 'Fleets' } } }),
        single: at('Work', 'A', 3, { locale }),
        other: at('Work', 'A', 4, { locale: { '1030': { displayName: 'Flåde' } } }),
      }),
    );
    const [group] = buildNavigation(model, { user: nobody }).groups;
    expect(group.items.map((item) => item.title)).toEqual(['My cars', 'Fleets', 'Fleet', 'Cars']);
  });

  it('sorts items and takes the title of the group', () => {
    const model = modelOf(
      entity('Boat', at('Work', 'Daily', 2)),
      entity('Car', at('Work', 'Daily', 1)),
    );
    const [group] = buildNavigation(model, { user: nobody }).groups;
    expect(group.title).toBe('Every day');
    expect(group.items.map((item) => item.title)).toEqual(['Cars', 'Boats']);
  });

  it('keeps items of another app', () => {
    const model = modelOf(entity('Boat', at('Work', 'Rare', 1, { app: 'Other' })));
    expect(buildNavigation(model, { user: nobody }).groups).toMatchObject([
      { title: 'Rare', items: [{ title: 'Boats' }] },
    ]);
  });

  it('lets an entity be in several places, also with a view', () => {
    const places = {
      all: at('Work', 'Daily', 1),
      late: at('Work', 'Daily', 2, { title: 'Late cars', viewName: 'Late' }),
    };
    const [group] = buildNavigation(modelOf(entity('Car', places)), { user: nobody }).groups;
    expect(group.items).toEqual([
      { key: 'car.all', entityName: 'car', viewName: null, title: 'Cars' },
      { key: 'car.late', entityName: 'car', viewName: 'Late', title: 'Late cars' },
    ]);
  });

  it('shows the groups of one area at a time', () => {
    const model = modelOf(entity('Car', at('Work', 'A', 1)), entity('Boat', at('Play', 'B', 2)));
    expect(buildNavigation(model, { user: nobody })).toMatchObject({
      areas: ['Work', 'Play'],
      area: 'Work',
      groups: [{ title: 'A' }],
    });
    expect(buildNavigation(model, { area: 'Play', user: nobody }).groups).toMatchObject([
      { title: 'B' },
    ]);
  });

  it('stays in an area until another is asked for, or the entity is only in another', () => {
    const roles = { allowed: ['Admin'] };
    const model = modelOf(
      entity('Car', at('Work', 'A', 1)),
      entity('Boat', at('Play', 'B', 2)),
      entity('Tool', { work: at('Work', 'A', 1), play: at('Play', 'B', 2) }),
      entity('Key', at('Closed', 'C', 3, { roles })),
    );
    const areaOf = (options: Omit<SitemapOptions, 'user'>) =>
      buildNavigation(model, { ...options, user: nobody }).area;
    expect(areaOf({})).toBe('Work');
    expect(areaOf({ lastArea: 'Play' })).toBe('Play');
    expect(areaOf({ lastArea: 'Play', entityName: 'tool' })).toBe('Play');
    expect(areaOf({ lastArea: 'Play', entityName: 'unplaced' })).toBe('Play');
    expect(areaOf({ lastArea: 'Play', entityName: 'car' })).toBe('Work');
    expect(areaOf({ area: 'Play', lastArea: 'Work', entityName: 'car' })).toBe('Play');
    expect(areaOf({ area: 'Closed', lastArea: 'Play' })).toBe('Play');
    expect(areaOf({ area: 'Nowhere', lastArea: 'Closed' })).toBe('Work');
  });

  it('hides items, and areas with nothing but closed items, from users without the role', () => {
    const roles = { allowed: ['Admin'] };
    const model = modelOf(
      entity('Car', { a: at('Work', 'A', 1), b: at('Work', 'A', 2, { roles, title: 'All cars' }) }),
      entity('Road', at('Work', 'A', 3, { roles: { allowed: ['Driver'] } })),
      entity('Key', at('Closed', 'B', 4, { roles })),
    );
    const titles = (...userRoles: string[]) => {
      const { areas, groups } = buildNavigation(model, { user: { roles: userRoles } });
      return [areas, groups.flatMap((group) => group.items.map((item) => item.title))];
    };
    expect(titles('Driver')).toEqual([['Work'], ['Cars', 'Roads']]);
    expect(titles('Driver', 'Admin')).toEqual([
      ['Work', 'Closed'],
      ['Cars', 'All cars', 'Roads'],
    ]);
  });
});
