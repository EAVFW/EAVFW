import type { SelectionGesture } from '../kit';

export interface Selection {
  ids: string[];
  /** Where the next range starts. */
  anchorId: string | null;
}

export const NO_SELECTION: Selection = { ids: [], anchorId: null };

/** @param rowIds - The rows on the page, in order. */
export function applyGesture(
  selection: Selection,
  gesture: SelectionGesture,
  rowIds: string[],
): Selection {
  switch (gesture.kind) {
    case 'all':
      return { ids: rowIds, anchorId: selection.anchorId };
    case 'clear':
      return NO_SELECTION;
    case 'only':
      return { ids: [gesture.id], anchorId: gesture.id };
    case 'toggle': {
      const isSelected = selection.ids.includes(gesture.id);
      const others = selection.ids.filter((id) => id !== gesture.id);
      return { ids: isSelected ? others : [...others, gesture.id], anchorId: gesture.id };
    }
    case 'range': {
      const anchorId = selection.anchorId ?? gesture.id;
      const ends = [rowIds.indexOf(anchorId), rowIds.indexOf(gesture.id)];
      if (ends.includes(-1)) return { ids: [gesture.id], anchorId: gesture.id };
      return { ids: rowIds.slice(Math.min(...ends), Math.max(...ends) + 1), anchorId };
    }
  }
}
