import { useEffect } from 'react';
import { useNavigation } from '@eavfw/core';
import type { ListStart, RecordListState } from '@eavfw/core';

/** What the address says about a list: `?search=paint&sort=hours+desc&page=2&filters={…}`. */
export function readListAddress(getParam: (name: string) => string | null): ListStart {
  const [logicalName, direction] = (getParam('sort') ?? '').split(' ');
  return {
    search: getParam('search') ?? '',
    sort: logicalName ? { logicalName, descending: direction === 'desc' } : undefined,
    page: Math.max(0, (Number(getParam('page')) || 1) - 1),
    filters: readFilters(getParam('filters')),
  };
}

/** As JSON, so a number is still a number. Anybody can write in the address, so it can be wrong. */
function readFilters(text: string | null): ListStart['filters'] {
  try {
    const filters: unknown = JSON.parse(text ?? '');
    return typeof filters === 'object' && filters ? (filters as ListStart['filters']) : undefined;
  } catch {
    return undefined;
  }
}

/** Empty for the order of the view, so a link shows the one the view has by then. */
function writeSort({ sort, columns }: RecordListState): string {
  if (!sort) return '';
  const usual = columns.find(({ defaultSort }) => defaultSort);
  const isUsual =
    usual?.field.logicalName === sort.logicalName &&
    (usual.defaultSort === 'descending') === sort.descending;
  return isUsual ? '' : `${sort.logicalName}${sort.descending ? ' desc' : ''}`;
}

/** Keeps the address up to date, so Back and a link show the list as it was. */
export function useListAddress(list: RecordListState): void {
  const { getParam, setParam } = useNavigation();
  useEffect(() => {
    const { search, page, filters } = list;
    const wanted = {
      search,
      sort: writeSort(list),
      page: page > 0 ? String(page + 1) : '',
      filters: Object.keys(filters).length > 0 ? JSON.stringify(filters) : '',
    };
    for (const [name, value] of Object.entries(wanted)) {
      if ((getParam(name) ?? '') !== value) setParam(name, value);
    }
  });
}
