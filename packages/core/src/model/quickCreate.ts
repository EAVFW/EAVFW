import type { EntityDefinition } from '@eavfw/manifest';

import type { Settings } from './types';

/**
 * The small form for a new record in a list, when the list's ribbon has `new.supportQuickCreate`.
 * Null when the entity has no form of that type.
 */
export function getQuickCreateForm(entity: EntityDefinition, ribbon: unknown): string | null {
  const command = (ribbon as Record<string, Settings | undefined> | undefined)?.new;
  if (!command?.supportQuickCreate) return null;
  const forms = Object.entries(entity.forms ?? {});
  return forms.find(([, form]) => form.type === 'QuickCreate')?.[0] ?? null;
}
