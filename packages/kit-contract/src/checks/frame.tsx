import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  button,
  choose,
  click,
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
        expect(document.querySelectorAll(`[data-region="${name}"]`), name).toHaveLength(1),
      );
      const { bottom } = region('content').getBoundingClientRect();
      expect(Math.abs(window.innerHeight - bottom)).toBeLessThan(30);
      expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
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
      expect(top(header)).toBeCloseTo(before.header - 200, 0);
      expect(fixed.map(top)).toEqual(before.fixed);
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
      expect(scroller.scrollTop).toBe(1000);
      expect(Math.abs(top(title) - before)).toBeLessThan(4);
      expect(scroller.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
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
      expect(tops[1]).toBe(tops[0]);
    },
  },
  {
    name: 'opens the navigation over the content when narrow',
    run: async ({ show }) => {
      await page.viewport(...NARROW);
      await show('Smal post');
      expect(document.querySelector('[data-region="navigation"]')).toBeNull();
      const before = region('content').getBoundingClientRect().width;
      expect(before).toBeGreaterThan(window.innerWidth * 0.9);
      await click(button(TOGGLE));
      await expect.element(page.getByRole('link', { name: 'Forfattere' })).toBeVisible();
      expect(region('content').getBoundingClientRect().width).toBe(before);
    },
  },
  {
    name: 'draws nothing for what does not exist',
    run: async ({ show }) => {
      await show('Uden bruger');
      ['navigation', 'commands', 'header'].forEach((name) =>
        expect(document.querySelector(`[data-region="${name}"]`), name).toBeNull(),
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
      expect(title.element().getAttribute('href')).toBe('#hjem');
      await title.hover();
      await expect
        .poll(
          () =>
            said(title.element()) + (document.querySelector('[role=tooltip]')?.textContent ?? ''),
        )
        .toContain('Hjem');
      expect(isLeftToBrowser(title.element())).toBe(true);
      expect(callsTo('onNavigate')).toEqual([]);
      await click(title);
      expect(callsTo('onNavigate')).toEqual([['#hjem']]);
    },
  },
  {
    name: 'toggles the navigation',
    run: async ({ show, callsTo }) => {
      await show('Med bruger');
      await expect.element(button(TOGGLE)).toHaveAttribute('aria-expanded', 'true');
      await click(button(TOGGLE));
      expect(callsTo('onToggle')).toHaveLength(1);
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
        await expect.element(profile).toBeVisible();
        await expect.element(profile.getByText('Bibliotekar')).toBeVisible();
        const signOut = profile.getByRole('link', { name: 'Log ud' });
        expect(signOut.element().getAttribute('href')).toBe('#log-ud');
        expect(isLeftToBrowser(signOut.element(), {}), 'a plain click signs out').toBe(true);
        await close();
        await expect.element(profile).not.toBeInTheDocument();
        await expect.poll(() => document.activeElement).toBe(badge.element());
      }
      expect(callsTo('onNavigate')).toEqual([]);
    },
  },
  {
    name: 'has no buttons when nobody is signed in',
    run: async ({ show }) => {
      await show('Uden bruger');
      expect(page.getByRole('button').elements()).toEqual([]);
    },
  },
];

export const navigation: Check[] = [
  {
    name: 'is a landmark with links and one current page',
    run: async ({ show, callsTo }) => {
      await show('Åben');
      expect(page.getByRole('navigation', { name: 'Navigation' }).element()).toBe(
        region('navigation'),
      );
      await expect.element(page.getByRole('img', { name: 'Bibliotekets logo' })).toBeVisible();
      await expect.element(page.getByText('Administration')).toBeVisible();
      const current = [...document.querySelectorAll('[aria-current="page"]')];
      expect(current.map((element) => element.textContent)).toEqual(['Bøger']);

      const link = page.getByRole('link', { name: 'Forfattere' });
      expect(isLeftToBrowser(link.element())).toBe(true);
      expect(callsTo('onNavigate')).toEqual([]);
      await click(link);
      expect(callsTo('onNavigate')).toEqual([['#Forfattere']]);
    },
  },
  {
    name: 'folds in and out',
    run: async ({ show, callsTo }) => {
      await show('Åben');
      await click(button(COLLAPSE));
      expect(callsTo('onOpenChange')).toEqual([[false]]);
      await expect.element(button(EXPAND)).toHaveAttribute('aria-expanded', 'false');
      await expect.element(page.getByText('Administration')).not.toBeInTheDocument();
      await click(button(EXPAND));
      expect(callsTo('onOpenChange')).toEqual([[false], [true]]);
    },
  },
  {
    name: 'is absent when narrow and closed',
    run: async ({ show }) => {
      await show('Smal, lukket');
      expect(page.getByRole('link').elements()).toEqual([]);
      expect(document.querySelector('[data-region="navigation"]')).toBeNull();
    },
  },
  {
    name: 'scrolls the current item into view',
    run: async ({ show }) => {
      await show('40 punkter, det sidste valgt');
      const link = page.getByRole('link', { name: 'Samling 40' }).element();
      const box = region('navigation').getBoundingClientRect();
      await expect
        .poll(() => link.getBoundingClientRect().bottom)
        .toBeLessThanOrEqual(box.bottom + 1);
      expect(top(link)).toBeGreaterThanOrEqual(box.top);
      expect(isDrawn(link)).toBe(true);
    },
  },
  {
    name: 'chooses an area',
    run: async ({ show, callsTo }) => {
      await show('10 områder');
      await choose(picker('Område'), 'Afdeling 3');
      expect(callsTo('onSelect')).toEqual([['Afdeling 3']]);
    },
  },
];
