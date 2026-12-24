import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import { findGaps, getDefaultListGaps, getPageGaps, getRelatedGaps } from '../model/gaps';

/**
 * What is missing on this form or view, in words.
 *
 * @param key - Null when the entity has no form or view of its own.
 * @param unused - See `getPageGaps`.
 */
export function useGaps(
  entityName: string,
  part: 'forms' | 'views',
  key: string | null,
  unused?: string,
): string[] {
  const { model, controls, kit } = useEav();
  return useMemo(() => {
    // A default form says at each field what it cannot draw.
    if (key === null) return part === 'views' ? getDefaultListGaps(model, entityName) : [];
    const known = { controls: Object.keys(controls), icons: kit.iconNames };
    const gaps = findGaps(model.manifest, known);
    const own = getPageGaps(gaps, entityName, [part, key], unused);
    return part === 'forms' ? [...own, ...getRelatedGaps(model, gaps, entityName, key)] : own;
  }, [model, controls, kit, entityName, part, key, unused]);
}
