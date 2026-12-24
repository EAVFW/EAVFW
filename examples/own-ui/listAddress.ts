import { useEffect } from 'react';
import { useNavigation } from '@eavfw/core';
import type { ListStart, RecordListState } from '@eavfw/core';

/** What the address says about a list: `?search=paint&sort=hours+desc&page=2`. */
export function readListAddress(getParam: (name: string) => string | null): ListStart {
  const [logicalName, direction] = (getParam('sort') ?? '').split(' ');
  return {
    search: getParam('search') ?? '',
    sort: logicalName ? { logicalName, descending: direction === 'desc' } : undefined,
    page: Math.max(0, (Number(getParam('page')) || 1) - 1),
  };
}

/** Keeps the address up to date, so Back and a link show the list as it was. */
export function useListAddress({ search, sort, page }: RecordListState): void {
  const { getParam, setParam } = useNavigation();
  useEffect(() => {
    const wanted = {
      search,
      sort: sort ? `${sort.logicalName}${sort.descending ? ' desc' : ''}` : '',
      page: page > 0 ? String(page + 1) : '',
    };
    for (const [name, value] of Object.entries(wanted)) {
      if ((getParam(name) ?? '') !== value) setParam(name, value);
    }
  });
}
