import type { RecordListState } from '../data/useRecordList';
import { useEav } from '../EavProvider';

interface ListPagerProps {
  list: RecordListState;
  canSelect: boolean;
}

/** Which records are shown, and the way to the others. Nothing for a view without pages. */
export function ListPager({ list, canSelect }: ListPagerProps) {
  const { kit, texts } = useEav();
  const { page, pageSize, total, records, setPage } = list;
  if (total === undefined || pageSize === null) return null;
  const words = texts.commands;
  const first = page * pageSize;
  const summary = words.pageSummary(
    records.length === 0 ? 0 : first + 1,
    records.length === 0 ? 0 : Math.min(first + records.length, total),
    total,
    canSelect ? list.selectedIds.length : null,
  );
  return (
    <kit.Pager
      summary={summary}
      current={words.page(page + 1)}
      onFirst={page > 0 ? () => setPage(0) : null}
      onPrevious={page > 0 ? () => setPage(page - 1) : null}
      onNext={first + pageSize < total ? () => setPage(page + 1) : null}
      texts={{ first: words.firstPage, previous: words.previousPage, next: words.nextPage }}
    />
  );
}
