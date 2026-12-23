import { useEav } from '../EavProvider';
import { RecordTable } from './RecordTable';
import type { RecordTableProps } from './RecordTable';

/** The list page of an entity. */
export function RecordList(props: RecordTableProps) {
  const { kit, model } = useEav();
  return (
    <kit.Page title={model.title(model.get(props.entityName), true)}>
      <RecordTable {...props} />
    </kit.Page>
  );
}
