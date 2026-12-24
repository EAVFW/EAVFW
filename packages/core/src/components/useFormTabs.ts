import { useId, useState } from 'react';

import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import type { TabItem } from '../kit';
import { getFields } from '../model/formModel';
import type { TabModel } from '../model/types';

export interface FormTabsState {
  /** The strip's ids, and the panel's, start with this. */
  idBase: string;
  items: TabItem[];
  /** Null when the form is empty. */
  selected: TabModel | null;
  select: (key: string) => void;
}

/** @param wantedKey - The tab to start on, e.g. from the address. */
export function useFormTabs(
  { tabs, openTabs, isTabLocked, errors }: RecordFormState,
  wantedKey: string | null = null,
): FormTabsState {
  const { texts } = useEav();
  const idBase = useId();
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const key = chosenKey ?? wantedKey;
  return {
    idBase,
    items: tabs.map((tab) => ({
      key: tab.key,
      title: tab.title,
      errorHint: getFields([tab]).some((field) => errors.fields[field.logicalName])
        ? texts.tabHasErrors
        : null,
      disabledHint: isTabLocked(tab) ? texts.tabAfterSave : null,
    })),
    selected: openTabs.find((tab) => tab.key === key) ?? openTabs[0] ?? null,
    select: setChosenKey,
  };
}
