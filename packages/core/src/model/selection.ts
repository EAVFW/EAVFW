import type { SelectionGesture } from '../kit';
import { notBuilt } from '../notBuilt';

export interface Selection {
  ids: string[];
  /** Where the next range starts. */
  anchorId: string | null;
}

/** @param rowIds - The rows on the page, in order. */
export type ApplyGesture = (
  selection: Selection,
  gesture: SelectionGesture,
  rowIds: string[],
) => Selection;

export const applyGesture: ApplyGesture = notBuilt('applyGesture');
