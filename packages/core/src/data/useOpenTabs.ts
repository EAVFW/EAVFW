import { useState } from 'react';

import { getFields } from '../model/formModel';
import type { FormModel, TabModel } from '../model/types';
import type { FieldErrors } from './serverErrors';

export interface OpenTabs {
  /** In the order of the form. */
  tabs: TabModel[];
  openTabs: TabModel[];
  /** Those of the form that can be opened, for a form with newer values than the one drawn. */
  findOpenTabs: (form: FormModel) => TabModel[];
  isTabLocked: (tab: TabModel) => boolean;
  /** Opens the tabs that have a field with an error. They stay open while it is being corrected. */
  openTabsWithErrors: (errors: FieldErrors) => void;
}

/**
 * A new record is saved from its first tab, and every tab is locked until then. When the server
 * asks for a field on another tab, that tab and the first one can be opened.
 */
export function useOpenTabs(form: FormModel, isNew: boolean, isDraft: boolean): OpenTabs {
  const [neededKeys, setNeededKeys] = useState<string[]>([]);
  const isNeeded = (tab: TabModel) => neededKeys.includes(tab.key);
  const findTabs = (within: FormModel) =>
    within.tabs.filter((tab) => !isNew || tab.visibleOnCreate || isNeeded(tab));
  const findOpenTabs = (within: FormModel) => {
    const found = findTabs(within);
    if (!isNew || isDraft) return found;
    const firstTab = found.find((tab) => tab.visibleOnCreate);
    return found.filter((tab) => tab === firstTab || isNeeded(tab));
  };
  const tabs = findTabs(form);
  const openTabs = findOpenTabs(form);
  const canChangeTab = !isNew || isDraft || openTabs.length > 1;
  return {
    tabs,
    openTabs,
    findOpenTabs,
    isTabLocked: (tab) => !canChangeTab || !openTabs.includes(tab),
    openTabsWithErrors: (errors) => {
      const keys = form.tabs
        .filter((tab) => getFields([tab]).some((field) => errors[field.logicalName]))
        .map((tab) => tab.key);
      setNeededKeys((old) => [...new Set([...old, ...keys])]);
    },
  };
}
