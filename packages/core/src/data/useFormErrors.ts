import { useState } from 'react';

import { useEav } from '../EavProvider';
import { getFields } from '../model/formModel';
import type { TabModel } from '../model/types';
import { checkFields } from '../rules/checkFields';
import { omit } from './objects';
import type { SaveErrors } from './serverErrors';
import { useLeftFields } from './useLeftFields';
import type { Values } from './values';

const NO_ERRORS: SaveErrors = { fields: {}, general: [] };

export interface FormErrorsOptions {
  /** As drawn. */
  openTabs: TabModel[];
  values: Values;
  stored: Values;
}

/** What is wrong: what the last save found, and what fields have been left with. */
export function useFormErrors({ openTabs, values, stored }: FormErrorsOptions) {
  const { model, texts } = useEav();
  const { left, setFocus } = useLeftFields();
  const [found, setFound] = useState(NO_ERRORS);
  const find = (tabs: TabModel[], now: Values) =>
    checkFields(getFields(tabs), { values: now, stored }, texts, model.locale);
  const live = Object.fromEntries(
    Object.entries(find(openTabs, values)).filter(([name]) => left.has(name)),
  );
  return {
    errors: { ...found, fields: { ...live, ...found.fields } },
    /** What is missing or wrong on some tabs. */
    find,
    setFound,
    /** After a change of these fields. */
    forget: (...names: string[]) =>
      setFound((old) => ({ ...old, fields: omit(old.fields, ...names) })),
    setFocus,
  };
}
