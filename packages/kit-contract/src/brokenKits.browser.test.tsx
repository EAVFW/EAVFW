import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import type { KitPart } from '@eavfw/core/kit';

import { htmlKit, HtmlRoot } from '.';
import { checksOf } from './checks';
import { runCheck } from './checks/stage';
import * as broken from './testBrokenParts';
import type { NarrowTable } from './types';

interface Fault {
  fault: string;
  part: KitPart;
  Broken: ComponentType<never>;
  /** The check that must see it, and what it must say. */
  check: string;
  complaint: RegExp;
  narrowTable?: NarrowTable;
}

const FAULTS: Fault[] = [
  {
    fault: 'a button without a name',
    part: 'Pager',
    Broken: broken.SilentPager,
    check: 'draws "Midt i listen"',
    complaint: /button-name/,
  },
  {
    fault: 'a command that has no room is lost',
    part: 'CommandBar',
    Broken: broken.ClippedCommandBar,
    check: 'loses no command when there is no room',
    complaint: /there is no menu for the commands without room/,
  },
  {
    fault: 'a disabled command runs',
    part: 'CommandBar',
    Broken: broken.EagerCommandBar,
    check: 'runs nothing that is disabled or busy, and says so',
    complaint: /a disabled command does not say so/,
  },
  {
    fault: 'a dialog that ignores Escape',
    part: 'Dialog',
    Broken: broken.StubbornDialog,
    check: 'takes focus, closes on Escape and gives focus back',
    complaint: /Escape does not close the dialog once/,
  },
  {
    fault: 'a dialog that is lost on a click outside',
    part: 'Dialog',
    Broken: broken.HastyDialog,
    check: 'stays on a click outside, and still closes on Escape',
    complaint: /a click outside closes it/,
  },
  {
    fault: 'a dialog with an X nobody asked for',
    part: 'Dialog',
    Broken: broken.CrossedDialog,
    check: 'starts on the main button when it has no X',
    complaint: /there is a button too many/,
  },
  {
    fault: 'a dialog that closes with the list inside it',
    part: 'Dialog',
    Broken: broken.EarlyDialog,
    check: 'closes only the pop-up inside on Escape',
    complaint: /Escape in a pop-up closes the dialog too/,
  },
  {
    fault: 'a dialog that lets focus out',
    part: 'Dialog',
    Broken: broken.LooseDialog,
    check: 'keeps focus inside',
    complaint: /focus leaves the dialog/,
  },
  {
    fault: 'a word that is not in the props',
    part: 'Message',
    Broken: broken.ChattyMessage,
    check: 'draws "Lykkedes"',
    complaint: /words that are not in the props/,
  },
  {
    fault: 'a word only a screen reader says',
    part: 'Search',
    Broken: broken.EnglishSearch,
    check: 'draws "Tom"',
    complaint: /words that are not in the props/,
  },
  {
    fault: 'a console error',
    part: 'Button',
    Broken: broken.KeylessButton,
    check: 'draws "Lang tekst"',
    complaint: /console errors/,
  },
  {
    fault: 'cells that are not links',
    part: 'Table',
    Broken: broken.ButtonLinks,
    check: 'is a named table with real links',
    complaint: /a cell with an address is not a link/,
  },
  {
    fault: 'a table that does not show the selection it is given',
    part: 'Table',
    Broken: broken.OwnSelectionTable,
    check: 'selects with checkboxes and shows what is selected',
    complaint: /the checkbox of a selected row is not checked/,
  },
  {
    fault: 'columns that are cut off',
    part: 'Table',
    Broken: broken.ClippedTable,
    check: 'shows every column it has room for, and none that is cut off',
    complaint: /is cut off/,
  },
  {
    fault: 'columns that are left out by a table that scrolls',
    part: 'Table',
    Broken: broken.FiveColumnTable,
    check: 'shows every column it has room for, and none that is cut off',
    complaint: /a table that scrolls leaves out columns/,
  },
  {
    fault: 'a column that is left out although there is room',
    part: 'Table',
    Broken: broken.FiveColumnTable,
    check: 'shows every column it has room for, and none that is cut off',
    complaint: /the columns are not the ones there is room for/,
    narrowTable: { dropsBelow: 50 },
  },
  {
    fault: 'a table that needs a mouse',
    part: 'Table',
    Broken: broken.MouseTable,
    check: 'works from the keyboard',
    complaint: /Space does not select the focused row/,
  },
  {
    fault: 'rows that only open when they can be selected',
    part: 'Table',
    Broken: broken.LockedTable,
    check: 'opens its rows when nothing can be selected',
    complaint: /does not open its rows/,
  },
  {
    fault: 'a locked tab that opens',
    part: 'Tabs',
    Broken: broken.OpenTabs,
    check: 'tells of errors and does not open a locked tab',
    complaint: /a locked tab does not say that it is disabled/,
  },
  {
    fault: 'a tab that opens when it gets focus',
    part: 'Tabs',
    Broken: broken.EagerTabs,
    check: 'moves with the arrow keys',
    complaint: /a tab opens before Enter/,
  },
  {
    fault: 'an error that does not belong to its field',
    part: 'TextField',
    Broken: broken.LooseErrorField,
    check: 'shows every error and ties it to the control',
    complaint: /a field with errors does not say that it is invalid/,
  },
  {
    fault: 'a date without room for its placeholder',
    part: 'DateField',
    Broken: broken.BrowserDateField,
    check: 'shows its placeholder when empty',
    complaint: /the placeholder is not shown/,
  },
  {
    fault: 'a lookup that finds the name among its options',
    part: 'LookupField',
    Broken: broken.ForgetfulLookup,
    check: 'clears a choice, also of a record that is not saved',
    complaint: /the record that is not saved is not shown/,
  },
  {
    fault: 'a lookup that takes Escape for leaving',
    part: 'LookupField',
    Broken: broken.HastyLookup,
    check: 'says when it is left, and keeps the name until something is typed',
    complaint: /Escape is taken for leaving/,
  },
  {
    fault: 'a header that does not scroll',
    part: 'Frame',
    Broken: broken.StickyHeaderFrame,
    check: 'scrolls the header with the content and keeps the rest',
    complaint: /Nothing scrolls here/,
  },
  {
    fault: 'progress that pushes the page down',
    part: 'Frame',
    Broken: broken.PushingFrame,
    check: 'gives progress no space',
    complaint: /progress moves the content/,
  },
  {
    fault: 'links that cannot open in a new tab',
    part: 'TopBar',
    Broken: broken.AppLinkTopBar,
    check: 'links to the start page and explains the link',
    complaint: /the title cannot open in a new tab/,
  },
  {
    fault: 'a profile that does not say whose it is',
    part: 'TopBar',
    Broken: broken.NamelessTopBar,
    check: 'shows the profile and gives focus back',
    complaint: /the profile does not show the user's name/,
  },
];

/** The suite is worth something only if it says no. The same checks pass for the sound kit. */
describe('a kit that is wrong on purpose', () => {
  it.each(FAULTS)('is caught: $fault', async (found) => {
    const { part, Broken, check: name, complaint, narrowTable = 'scrolls' } = found;
    const check = checksOf(part).find((candidate) => candidate.name === name);
    if (!check) throw new Error(`${part} has no check named "${name}"`);
    const kit = { ...htmlKit, [part]: Broken };
    await expect(runCheck({ kit, Root: HtmlRoot, narrowTable }, part, check)).rejects.toThrow(
      complaint,
    );
  });
});
