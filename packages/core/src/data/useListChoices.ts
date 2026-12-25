import { useState } from 'react';

import type { SelectionGesture } from '../kit';
import type { ColumnFilter } from '../model/filterModel';
import type { ListSort } from '../model/listModel';
import { applyGesture, NO_SELECTION } from '../model/selection';
import { omit } from './objects';

/** What a list begins with, e.g. from the address. After that the user decides. */
export interface ListStart {
  search?: string;
  /** Leave out for the one of the view. */
  sort?: ListSort;
  /** The first is 0. */
  page?: number;
  /** By column key. */
  filters?: Record<string, ColumnFilter>;
}

const NOTHING: ListStart = {};

/**
 * What the user has chosen in a list. A new search, order or filter shows the first page.
 *
 * @param source - What is listed. The first page is shown when it changes too.
 */
export function useListChoices(source: string, start: ListStart = NOTHING) {
  const [page, setPage] = useState(start.page ?? 0);
  const [search, setSearch] = useState(start.search ?? '');
  const [sort, setSort] = useState(start.sort);
  const [filters, setFilters] = useState(start.filters ?? {});
  const [selection, setSelection] = useState(NO_SELECTION);
  const [shownSource, setShownSource] = useState(source);

  const goToPage = (next: number) => {
    setPage(next);
    setSelection(NO_SELECTION);
  };
  if (source !== shownSource) {
    setShownSource(source);
    goToPage(0);
  }
  return {
    page,
    goToPage,
    search,
    setSearch: (text: string) => {
      setSearch(text);
      goToPage(0);
    },
    sort,
    setSort: (next: ListSort) => {
      setSort(next);
      goToPage(0);
    },
    filters,
    setFilter: (columnKey: string, next: ColumnFilter | null) => {
      if (!next && !filters[columnKey]) return;
      setFilters((old) => (next ? { ...old, [columnKey]: next } : omit(old, columnKey)));
      goToPage(0);
    },
    selection,
    select: (gesture: SelectionGesture, shownIds: string[]) =>
      setSelection((old) => applyGesture(old, gesture, shownIds)),
  };
}
