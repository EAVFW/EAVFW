import type { EntityDefinition } from '@eavfw/manifest';

import type { ExpressionScope } from '../expressions';
import { getShownEntries } from './commands';
import { entriesOf, localize } from './EntityModel';
import type { EntityModel } from './EntityModel';
import { getIconName } from './manifestCommand';
import type { Settings } from './types';

/** On a list, or on the form of a record. */
export type TriggerPlace = 'list' | 'form';

export interface WizardCommandModel {
  wizardName: string;
  key: string;
  label: string;
  icon: string | null;
}

const opensOnNew = ({ ribbon }: Settings): boolean => ribbon === 'NEW';

const hasCommand = ({ ribbon }: Settings): boolean => typeof ribbon === 'object' && ribbon !== null;

/** Whether something opens the wizard when the manifest has a trigger like this. */
export const isKnownTrigger = (trigger: Settings): boolean =>
  opensOnNew(trigger) || hasCommand(trigger);

/** The first wizard that takes the place of the page for a new record. */
export const getWizardForNew = (entity: EntityDefinition): string | null =>
  entriesOf(entity.wizards).find(([, { triggers }]) =>
    entriesOf(triggers).some(([, trigger]) => opensOnNew(trigger)),
  )?.[0] ?? null;

/** The commands that open wizards. They are named after their triggers. */
export function getWizardCommands(
  model: EntityModel,
  entity: EntityDefinition,
  place: TriggerPlace,
  scope: ExpressionScope,
): WizardCommandModel[] {
  return entriesOf(entity.wizards).flatMap(([wizardName, { triggers }]) => {
    const commands = entriesOf(triggers)
      .filter(([, trigger]) => hasCommand(trigger))
      .filter(([, { visibleForForms }]) => place === 'list' || visibleForForms !== false)
      .map(([key, { ribbon }]): [string, unknown] => [key, ribbon]);
    return getShownEntries(Object.fromEntries(commands), scope).map(([key, ribbon]) => ({
      wizardName,
      key: `${wizardName}/${key}`,
      label: getLabel(model, key),
      icon: getIconName(ribbon) ?? null,
    }));
  });
}

function getLabel({ manifest, locale }: EntityModel, key: string): string {
  const text = localize(manifest.localization?.[key], 'value', locale) ?? key;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
