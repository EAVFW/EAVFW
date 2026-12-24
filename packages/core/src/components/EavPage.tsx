import { AppFrame } from './AppFrame';
import { RecordForm } from './RecordForm';
import { RecordList } from './RecordList';

export interface EavPageProps {
  /** Leave out on the start page, which is only the frame. */
  entityName?: string;
  /** `new` for a record that does not exist yet. Leave out for the list. */
  recordId?: string;
  viewName?: string;
}

/** What an address shows: the frame with a record or a list in it. Keep it mounted between them. */
export function EavPage({ entityName, recordId, viewName }: EavPageProps) {
  return (
    <AppFrame>
      {entityName && recordId && (
        <RecordForm entityName={entityName} recordId={recordId === 'new' ? undefined : recordId} />
      )}
      {entityName && !recordId && <RecordList entityName={entityName} viewName={viewName} />}
    </AppFrame>
  );
}
