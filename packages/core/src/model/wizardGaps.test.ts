import { expect, it } from 'vitest';

import { knownNames } from '../extensions';
import { testAppManifest } from '../testAppManifest';
import { findWizardGaps } from './wizardGaps';

const section = {
  html: '<p>Hello</p>',
  schema: {
    properties: {
      name: { type: 'string' },
      place: { type: 'object' },
      size: {
        type: 'object',
        properties: {
          width: { type: 'number' },
          tags: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
  columns: { C: { sections: { S: { control: 'Map' } } } },
  fields: { Name: { visible: '@isLate()' }, Hours: { control: 'Stars' }, Unknown: {} },
};
const wizards = {
  Plan: {
    triggers: { onNew: {} },
    tabs: {
      A: { onTransitionOut: { workflow: 'Send' }, columns: { C: { sections: { S: section } } } },
      B: { control: 'Summary', actions: { send: { text: 'Send', workflow: 'Send' } } },
    },
  },
};
const { attributes } = testAppManifest.entities.Task;

const find = (...given: Parameters<typeof knownNames>) =>
  findWizardGaps(wizards, attributes, knownNames(...given)).map(({ kind, detail }) => [
    kind,
    detail,
  ]);

it('names what a wizard asks for and does not get', () => {
  expect(find({}, { iconNames: [] })).toEqual([
    ['wizard', 'onNew'],
    ['control', 'Map'],
    ['wizard', 'place'],
    ['wizard', 'tags'],
    ['expression', 'visible'],
    ['control', 'Stars'],
    ['wizard', 'Unknown'],
    ['control', 'Summary'],
  ]);
});

it('says nothing about what the app has registered', () => {
  const nothing = () => null;
  const extensions = {
    controls: { Stars: nothing },
    panels: { Summary: nothing, Map: nothing },
    functions: { isLate: () => true },
  };
  expect(find(extensions, { iconNames: [] })).toEqual([
    ['wizard', 'onNew'],
    ['wizard', 'place'],
    ['wizard', 'tags'],
    ['wizard', 'Unknown'],
  ]);
});
