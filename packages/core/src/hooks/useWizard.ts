import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import { getWizardForNew } from '../model/wizardTriggers';
import type { OpenWizard, SessionState } from '../session';
import { useSessionValue } from '../useSession';

export interface WizardOpener {
  current: OpenWizard | null;
  /** @param wizardName - Key under the entity's `wizards` in the manifest. */
  open: (entityName: string, wizardName: string) => void;
  close: () => void;
}

const wizardOf = (state: SessionState) => state.wizard;

/**
 * Opens a wizard of the manifest over the page.
 *
 * @example
 * ```ts
 * const { open } = useWizard();
 * open('order', 'NewOrder');
 * ```
 */
export function useWizard(): WizardOpener {
  const { session, model } = useEav();
  const current = useSessionValue(wizardOf);
  return useMemo(
    () => ({
      current,
      open: (entityName, wizardName) => {
        if (!model.get(entityName).wizards?.[wizardName]) {
          throw new Error(`The entity "${entityName}" has no wizard named "${wizardName}"`);
        }
        session.setWizard({ entityName, wizardName });
      },
      close: () => session.setWizard(null),
    }),
    [session, model, current],
  );
}

/** Opens the wizard that takes the place of the page for a new record. Null when there is none. */
export function useWizardForNew(entityName: string): (() => void) | null {
  const { model } = useEav();
  const { open } = useWizard();
  const wizardName = getWizardForNew(model.get(entityName));
  return wizardName === null ? null : () => open(entityName, wizardName);
}
