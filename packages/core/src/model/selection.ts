import type { SelectionGesture } from '../kit';

export interface Selection {
  ids: string[];
  /** Where the next range starts; null for the first row. */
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
      return { ids: [], anchorId: selection.anchorId };
    case 'anchor':
      return { ids: selection.ids, anchorId: gesture.id };
    case 'only':
      return { ids: [gesture.id], anchorId: gesture.id };
    case 'toggle': {
      const isSelected = selection.ids.includes(gesture.id);
      const others = selection.ids.filter((id) => id !== gesture.id);
      return { ids: isSelected ? others : [...others, gesture.id], anchorId: gesture.id };
    }
    case 'range':
      return rangeTo(gesture.id, selection.anchorId, rowIds);
    case 'addRange': {
      const range = rangeTo(gesture.id, selection.anchorId, rowIds);
      return { ...range, ids: [...new Set([...selection.ids, ...range.ids])] };
    }
  }
}

function rangeTo(id: string, from: string | null, rowIds: string[]): Selection {
  const anchorId = from ?? rowIds[0];
  const ends = [rowIds.indexOf(anchorId), rowIds.indexOf(id)];
  if (ends.includes(-1)) return { ids: [id], anchorId: id };
  return { ids: rowIds.slice(Math.min(...ends), Math.max(...ends) + 1), anchorId };
}
