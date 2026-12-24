import { useMemo } from 'react';

import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import type { ExpressionScope } from '../expressions';

const NO_FUNCTIONS = {};

/**
 * What the manifest's expressions can read, for `evaluate`, `resolveFlag` and `resolveText`.
 *
 * @param values - Of the form. Give the same object until something changes.
 * @example
 * ```ts
 * const scope = useExpressionScope(form.values);
 * const isShown = resolveFlag(settings.visible, scope, true);
 * ```
 */
export function useExpressionScope(values: Values): ExpressionScope {
  const { user, extensions } = useEav();
  const { functions = NO_FUNCTIONS } = extensions;
  return useMemo(() => ({ values, user, functions }), [values, user, functions]);
}
