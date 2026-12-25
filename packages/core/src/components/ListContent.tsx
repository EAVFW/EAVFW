import type { RecordListState } from '../data/useRecordList';
import { useLayoutSize } from '../data/useLayoutSize';
import { useEav } from '../EavProvider';
import type { ListViewProps } from '../extensions';
import { canSelect, getView } from '../model/viewSettings';
import { ListPager } from './ListPager';
import { RecordCards } from './RecordCards';
import { RecordTable } from './RecordTable';
import { Registered } from './Registered';

export interface ListContentProps {
  list: RecordListState;
  /** See `TableProps`. */
  fillsHeight: boolean;
}

/**
 * The records of a list, drawn as the view says: `type` names something of the app that takes the
 * whole place, `control` something above the usual pages. Otherwise a table, or in
 * a narrow window cards when the view is `mobile`.
 */
export function ListContent({ list, fillsHeight }: ListContentProps) {
  const { extensions } = useEav();
  const isNarrow = useLayoutSize() === 'narrow';
  const view = getView(list.entity, list.viewName);
  const find = (name: string | undefined) => (name && extensions.views?.[name]) || null;
  const Whole = find(view?.type);
  const Rows = find(view?.control);
  const props: ListViewProps = { list, settings: { ...view } };
  if (Whole) {
    return (
      <Registered>
        <Whole {...props} />
      </Registered>
    );
  }
  if (Rows) {
    return (
      <>
        <Registered>
          <Rows {...props} />
        </Registered>
        <ListPager list={list} canSelect={canSelect(list.entity, list.viewName)} />
      </>
    );
  }
  if (isNarrow && view?.mobile) return <RecordCards list={list} />;
  return <RecordTable list={list} fillsHeight={fillsHeight} />;
}
