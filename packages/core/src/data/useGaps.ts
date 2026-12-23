import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import { findGaps, getPageGaps } from '../model/gaps';

/** What is missing on this form or view, in words. */
export function useGaps(entityName: string, part: 'forms' | 'views', key: string | null): string[] {
  const { model, controls, kit } = useEav();
  return useMemo(() => {
    if (key === null) return [];
    const known = { controls: Object.keys(controls), icons: kit.iconNames };
    return getPageGaps(findGaps(model.manifest, known), entityName, [part, key]);
  }, [model, controls, kit, entityName, part, key]);
}
