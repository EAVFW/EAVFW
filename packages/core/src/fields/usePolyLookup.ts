import { useState } from 'react';
import type { IRecord } from '@eavfw/manifest';

import { isDraftSent } from '../data/formEdits';
import type { RecordFormState } from '../data/useRecordForm';
import type { Values } from '../data/values';
import { choosePolyDraft, choosePolyRecord, readPolyLookup } from '../model/polyValues';
import type { FieldModel } from '../model/types';

export interface PolyLookup {
  /** The lookups to choose between, one for each kind of record. */
  targets: FieldModel[];
  /** The one chosen now. Undefined when the manifest names no kinds. */
  target: FieldModel | undefined;
  setTarget: (target: FieldModel) => void;
  /** What the field points at, when it is of the chosen kind. */
  id: string | null;
  record: IRecord | undefined;
  /** A new record that is saved together with this one. */
  draft: Values | null;
  /** It cannot be changed until the record is read again. */
  isSent: boolean;
  choose: (id: string | null) => void;
  setDraft: (draft: Values) => void;
}

/** What the user chose last. */
interface Picked {
  id: string | null;
  /** The name of the lookup to that kind of record. */
  kind: string;
}

/**
 * A lookup that can point at records of several kinds, wherever the manifest keeps them.
 *
 * @example
 * ```tsx
 * const { targets, target, setTarget, id, choose } = usePolyLookup(field, form);
 * ```
 */
export function usePolyLookup(field: FieldModel, form: RecordFormState): PolyLookup {
  const [chosen, setChosen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const { targets } = field;
  const find = (name: string | null) => targets.find(({ logicalName }) => logicalName === name);
  const current = readPolyLookup(field, form.values);
  const stored = readPolyLookup(field, { ...form.record });
  // Right after a choice the record says only which id it has, and not of which kind.
  const kind = current.target ?? (picked?.id === current.id ? find(picked.kind) : undefined);
  const target = find(chosen) ?? kind ?? targets[0];
  const isShown = !kind || kind === target;
  return {
    targets,
    target,
    setTarget: ({ logicalName }) => setChosen(logicalName),
    id: isShown ? current.id : null,
    record: isShown ? current.record : undefined,
    draft: isShown ? current.draft : null,
    isSent: isDraftSent(current.unsaved, stored.unsaved, form.isSaving),
    choose: (id) => {
      if (!target) return;
      setChosen(target.logicalName);
      if (id) setPicked({ id, kind: target.logicalName });
      form.setValues(choosePolyRecord(field, form.getNewRecord(), target, id));
    },
    setDraft: (draft) => {
      if (!target) return;
      setChosen(target.logicalName);
      form.setValues(choosePolyDraft(field, form.getNewRecord(), target, draft));
    },
  };
}
