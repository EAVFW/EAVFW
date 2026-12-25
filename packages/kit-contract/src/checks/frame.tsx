import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  button,
  choose,
  click,
  expectElement,
  expectVisible,
  isDrawn,
  isLeftToBrowser,
  picker,
  region,
  said,
  scrollerOf,
  top,
} from './queries';
import { NARROW } from './stage';
import type { Check } from './stage';

const TOGGLE = 'Vis eller skjul navigationen';
const EXPAND = 'Fold navigationen ud';
const COLLAPSE = 'Fold navigationen sammen';

export const frame: Check[] = [
  {
    name: 'fills its container and marks its regions',
    run: async ({ show }) => {
      await show('Post');
      ['topbar', 'navigation', 'commands', 'messages', 'header', 'content'].forEach((name) =>
        expect(
          document.querySelectorAll(`[data-region="${name}"]`),
          `the ${name} region is not there once`,
        ).toHaveLength(1),
      );
      const { bottom } = region('content').getBoundingClientRect();
      expect(
        Math.abs(window.innerHeight - bottom),
        'the content does not reach the bottom of the window',
      ).toBeLessThan(30);
      expect(document.documentElement.scrollHeight, 'the page itself scrolls').toBeLessThanOrEqual(
        window.innerHeight,
      );
    },
  },
  {
    name: 'scrolls the header with the content and keeps the rest',
    run: async ({ show }) => {
      await show('Lang post med besked og fremdrift');
      const fixed = (['topbar', 'navigation', 'commands', 'messages'] as const).map(region);
      const header = region('header');
      const before = { header: top(header), fixed: fixed.map(top) };
      scrollerOf(header).scrollTop = 200;
      expect(top(header), 'the header does not scroll with the content').toBeCloseTo(
        before.header - 200,
        0,
      );
      expect(fixed.map(top), 'the bars scroll with the content').toEqual(before.fixed);
    },
  },
  {
    name: 'lets a list scroll under its own column header',
    run: async ({ show }) => {
      await show('Liste');
      const title = page.getByRole('columnheader', { name: 'Titel' }).element();
      const scroller = scrollerOf(page.getByText('Vinterhaven 63').first().element());
      const before = top(title);
      scroller.scrollTop = 1000;
      expect(scroller.scrollTop, 'the list does not scroll').toBe(1000);
      expect(Math.abs(top(title) - before), 'the header of the list scrolls away').toBeLessThan(4);
      expect(
        scroller.getBoundingClientRect().bottom,
        'the list goes below the window',
      ).toBeLessThanOrEqual(window.innerHeight);
    },
  },
  {
    name: 'gives progress no space',
    run: async ({ draw }) => {
      const tops: number[] = [];
      for (const isActive of [false, true]) {
        await draw((kit) => (
          <kit.Frame
            size="wide"
            topBar={null}
            navigation={null}
            commands={null}
            messages={null}
            progress={<kit.Progress label="Henter" isActive={isActive} />}
            header={null}
            contentFillsHeight={false}
          >
            <p id="indhold">Indhold</p>
          </kit.Frame>
        ));
        tops.push(top(page.getByText('Indhold').element()));
      }
      expect(tops[1], 'progress moves the content').toBe(tops[0]);
    },
  },
  {
    name: 'opens the navigation over the content when narrow',
    run: async ({ show }) => {
      await page.viewport(...NARROW);
      await show('Smal post');
      expect(
        document.querySelector('[data-region="navigation"]'),
        'the navigation takes up space in a narrow window',
      ).toBeNull();
      const before = region('content').getBoundingClientRect().width;
      expect(before, 'the content does not fill a narrow window').toBeGreaterThan(
        window.innerWidth * 0.9,
      );
      await click(button(TOGGLE));
      await expectVisible(
        page.getByRole('link', { name: 'Forfattere' }),
        'the navigation does not open',
      );
      expect(
        region('content').getBoundingClientRect().width,
        'the open navigation moves the content',
      ).toBe(before);
    },
  },
  {
    name: 'draws nothing for what does not exist',
    run: async ({ show }) => {
      await show('Uden bruger');
      ['navigation', 'commands', 'header'].forEach((name) =>
        expect(
          document.querySelector(`[data-region="${name}"]`),
          `there is an empty ${name} region`,
        ).toBeNull(),
      );
    },
  },
];

export const topBar: Check[] = [
  {
    name: 'links to the start page and explains the link',
    run: async ({ show, callsTo }) => {
      await show('Med bruger');
      const title = page.getByRole('link', { name: 'Bibliotek' });
      expect(
        title.element().getAttribute('href'),
        'the title does not link to the start page',
      ).toBe('#hjem');
      await title.hover();
      await expect
        .poll(
          () =>
            said(title.element()) + (document.querySelector('[role=tooltip]')?.textContent ?? ''),
          { message: 'the title does not say where it goes' },
        )
        .toContain('Hjem');
      expect(isLeftToBrowser(title.element()), 'the title cannot open in a new tab').toBe(true);
      expect(callsTo('onNavigate'), 'a Ctrl+click on the title also opens it here').toEqual([]);
      await click(title);
      expect(callsTo('onNavigate'), 'a click on the title does not go there').toEqual([['#hjem']]);
    },
  },
  {
    name: 'toggles the navigation',
    run: async ({ show, callsTo }) => {
      await show('Med bruger');
      await expectElement(
        button(TOGGLE),
        'the button does not say that the navigation is open',
      ).toHaveAttribute('aria-expanded', 'true');
      await click(button(TOGGLE));
      expect(callsTo('onToggle'), 'the button does not toggle the navigation').toHaveLength(1);
    },
  },
  {
    name: 'shows the profile and gives focus back',
    run: async ({ show, callsTo }) => {
      await show('Med bruger');
      const badge = page.getByRole('button', { name: 'Åbn profil for Mikkel Lund' });
      const profile = page.getByRole('dialog', { name: 'Brugerprofil' });
      for (const close of [
        () => page.getByRole('button', { name: 'Luk' }).click(),
        () => userEvent.keyboard('{Escape}'),
      ]) {
        await click(badge);
        await expectVisible(profile, 'the profile does not open');
        await expectVisible(
          profile.getByText('Mikkel Lund', { exact: true }),
          "the profile does not show the user's name",
        );
        await expectVisible(
          profile.getByText('Bibliotekar'),
          "the profile does not show the user's roles",
        );
        const signOut = profile.getByRole('link', { name: 'Log ud' });
        expect(
          signOut.element().getAttribute('href'),
          'the link to sign out goes somewhere else',
        ).toBe('#log-ud');
        expect(isLeftToBrowser(signOut.element(), {}), 'a plain click signs out').toBe(true);
        await close();
        await expectElement(profile, 'the profile does not close').not.toBeInTheDocument();
        await expect
          .poll(() => document.activeElement, { message: 'the profile does not give focus back' })
          .toBe(badge.element());
      }
      expect(callsTo('onNavigate'), 'signing out goes through the app').toEqual([]);
    },
  },
  {
    name: 'has no buttons when nobody is signed in',
    run: async ({ show }) => {
      await show('Uden bruger');
      expect(
        page.getByRole('button').elements(),
        'there is a button when nobody is signed in',
      ).toEqual([]);
    },
  },
];

export const navigation: Check[] = [
  {
    name: 'is a landmark with links and one current page',
    run: async ({ show, callsTo }) => {
      await show('Åben');
      expect(
        page.getByRole('navigation', { name: 'Navigation' }).element(),
        'the navigation region is not the landmark',
      ).toBe(region('navigation'));
      await expectVisible(
        page.getByRole('img', { name: 'Bibliotekets logo' }),
        'the logo is not shown',
      );
      await expectVisible(page.getByText('Administration'), 'the name of the group is not shown');
      const current = [...document.querySelectorAll('[aria-current="page"]')];
      expect(
        current.map((element) => element.textContent),
        'the current page is not the only one marked',
      ).toEqual(['Bøger']);

      const link = page.getByRole('link', { name: 'Forfattere' });
      expect(isLeftToBrowser(link.element()), 'a link cannot open in a new tab').toBe(true);
      expect(callsTo('onNavigate'), 'a Ctrl+click on a link also opens it here').toEqual([]);
      await click(link);
      expect(callsTo('onNavigate'), 'a click on a link does not go there').toEqual([
        ['#Forfattere'],
      ]);
    },
  },
  {
    name: 'moves between the links with Up and Down, round and round',
    run: async ({ show }) => {
      await show('Åben');
      const link = (name: string) => page.getByRole('link', { name }).element() as HTMLElement;
      link('Bøger').focus();
      const steps = [
        ['{ArrowDown}', 'Forfattere'],
        ['{ArrowUp}{ArrowUp}', 'Medarbejdere'],
        ['{ArrowDown}', 'Bøger'],
        ['{Tab}', 'Forfattere'],
      ];
      for (const [keys, name] of steps) {
        await userEvent.keyboard(keys);
        await expect
          .poll(() => document.activeElement?.textContent, {
            message: `${keys} does not go to the right link`,
          })
          .toBe(name);
      }
    },
  },
  {
    name: 'folds in and out',
    run: async ({ show, callsTo }) => {
      await show('Åben');
      await click(button(COLLAPSE));
      expect(callsTo('onOpenChange'), 'folding in is not reported').toEqual([[false]]);
      await expectElement(
        button(EXPAND),
        'the button does not say that the navigation is closed',
      ).toHaveAttribute('aria-expanded', 'false');
      await expectElement(
        page.getByText('Administration'),
        'the closed navigation still shows its groups',
      ).not.toBeInTheDocument();
      await click(button(EXPAND));
      expect(callsTo('onOpenChange'), 'folding out is not reported').toEqual([[false], [true]]);
    },
  },
  {
    name: 'is absent when narrow and closed',
    run: async ({ show }) => {
      await show('Smal, lukket');
      expect(page.getByRole('link').elements(), 'a closed navigation has links').toEqual([]);
      expect(
        document.querySelector('[data-region="navigation"]'),
        'a closed navigation takes up space',
      ).toBeNull();
    },
  },
  {
    name: 'scrolls the current item into view',
    run: async ({ show }) => {
      await show('40 punkter, det sidste valgt');
      const link = page.getByRole('link', { name: 'Samling 40' }).element();
      const box = region('navigation').getBoundingClientRect();
      await expect
        .poll(() => link.getBoundingClientRect().bottom, {
          message: 'the current item is below the edge',
        })
        .toBeLessThanOrEqual(box.bottom + 1);
      expect(top(link), 'the current item is above the edge').toBeGreaterThanOrEqual(box.top);
      expect(isDrawn(link), 'the current item is not drawn').toBe(true);
    },
  },
  {
    name: 'chooses an area',
    run: async ({ show, callsTo }) => {
      await show('10 områder');
      await choose(picker('Område'), 'Afdeling 3');
      expect(callsTo('onSelect'), 'the choice of area is not reported').toEqual([['Afdeling 3']]);
    },
  },
];
