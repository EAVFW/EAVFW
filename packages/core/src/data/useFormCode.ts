import { useEffect, useRef } from 'react';

import { useEav } from '../EavProvider';
import { useCurrentRecord } from '../hooks/useCurrentRecord';
import { readScripts } from '../model/formScripts';
import type { FormModel } from '../model/types';
import type { Values } from './values';

/** Asks the app's checks named in `scripts.preSave` of a form. Gives what stops the save. */
export function useSaveChecks(entityName: string) {
  const { checks = {} } = useEav().extensions;
  return async ({ settings }: FormModel, values: Values): Promise<string[]> => {
    const answers = await Promise.all(
      readScripts(settings, 'preSave').map((name) => checks[name]?.(values, entityName)),
    );
    return answers.flatMap((answer) => answer ?? []);
  };
}

/** Runs the functions named in `scripts.onInit` once, for the record of the form around it. */
export function useFormScripts({ settings }: FormModel) {
  const { scripts = {} } = useEav().extensions;
  const record = useCurrentRecord();
  const hasRun = useRef(false);
  useEffect(() => {
    if (!record || hasRun.current) return;
    hasRun.current = true;
    for (const name of readScripts(settings, 'onInit')) scripts[name]?.(record);
  }, [settings, record, scripts]);
}
