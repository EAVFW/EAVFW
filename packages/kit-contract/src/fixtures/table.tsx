import type { ReactNode } from 'react';
import type {
  ColumnPanel,
  SelectionGesture,
  TableColumn,
  TableProps,
  TableRow,
  UiKit,
} from '@eavfw/core/kit';

import type { Recorder } from '../types';
import { Keep } from './shared';

const column = (key: string, label: string, changes: Partial<TableColumn> = {}): TableColumn => ({
  key,
  label,
  isNumeric: false,
  icon: null,
  sort: null,
  filterHint: null,
  ...changes,
});

export const COLUMNS: TableColumn[] = [
  column('title', 'Titel'),
  column('author', 'Forfatter'),
  column('pages', 'Sider', { isNumeric: true }),
  column('shelf', 'Placering'),
];

const TITLES = ['Havets stemmer', 'Det stille fyr', 'Vinterhaven', 'Nattens kort', 'Under broen'];
const AUTHORS = ['Anna Holm', 'Bent Krogh', 'Clara Winther'];

export function makeRows(count: number): TableRow[] {
  return Array.from({ length: count }, (_, index) => {
    const id = String(index + 1);
    const title = `${TITLES[index % TITLES.length]} ${id}`;
    const author = AUTHORS[index % AUTHORS.length] ?? '';
    const href = `#bog-${id}`;
    return {
      id,
      label: title,
      href,
      cells: [
        { key: 'title', content: title, href },
        { key: 'author', content: author, href: `#${encodeURIComponent(author)}` },
        { key: 'pages', content: String(120 + ((index * 37) % 400)), href: null },
        { key: 'shelf', content: `Reol ${1 + (index % 9)}`, href: null },
      ],
    };
  });
}

/** Stands in for the core's own selection; a range is only the row that was clicked. */
function select(ids: string[], gesture: SelectionGesture, rows: TableRow[]): string[] {
  switch (gesture.kind) {
    case 'all':
      return rows.map((row) => row.id);
    case 'clear':
      return [];
    case 'only':
      return [gesture.id];
    default:
      return ids.includes(gesture.id)
        ? ids.filter((id) => id !== gesture.id)
        : [...ids, gesture.id];
  }
}

const drawPanel = (
  record: Recorder,
  openKey: string | null,
  setOpenKey: (key: string | null) => void,
  content: ReactNode,
): ColumnPanel => ({
  openKey,
  onOpenChange: (key) => {
    record('columnPanel.onOpenChange')(key);
    setOpenKey(key);
  },
  buttonLabel: (label) => `Filtrer ${label}`,
  title: 'Filtrer kolonnen',
  closeLabel: 'Luk',
  content,
});

export interface TableOptions extends Partial<Omit<TableProps, 'pager'>> {
  hasPanel?: boolean;
  isSelectable?: boolean;
  selectedIds?: string[];
  pager?: (kit: UiKit, record: Recorder, selected: number) => ReactNode;
}

export const PAGER: TableOptions['pager'] = (kit, record, selected) => (
  <kit.Pager
    summary={`1 - 100 af 240 (${selected} valgt)`}
    current="Side 1"
    onFirst={null}
    onPrevious={null}
    onNext={() => record('onNext')()}
    texts={{ first: 'Første side', previous: 'Forrige side', next: 'Næste side' }}
  />
);

/** Keeps the selection and the open column, and notes every call. */
export function drawTable(kit: UiKit, record: Recorder, options: TableOptions = {}) {
  const { hasPanel = true, isSelectable = true, selectedIds = [], pager, ...props } = options;
  const rows = props.rows ?? makeRows(5);
  return (
    <Keep initial={{ selectedIds, openKey: null as string | null }}>
      {(state, setState) => (
        <kit.Table
          label="Bøger"
          columns={COLUMNS}
          rows={rows}
          onSort={null}
          columnPanel={
            hasPanel
              ? drawPanel(
                  record,
                  state.openKey,
                  (openKey) => setState({ ...state, openKey }),
                  <kit.Button intent="primary" onClick={() => record('onClick')('Anvend')}>
                    Anvend
                  </kit.Button>,
                )
              : null
          }
          selection={
            isSelectable
              ? {
                  selectedIds: state.selectedIds,
                  onGesture: (gesture) => {
                    record('onGesture')(gesture);
                    setState({ ...state, selectedIds: select(state.selectedIds, gesture, rows) });
                  },
                  texts: { selectAll: 'Vælg alle', selectRow: (label) => `Vælg ${label}` },
                }
              : null
          }
          openOn="doubleClick"
          onOpen={record('onOpen')}
          onNavigate={record('onNavigate')}
          isLoading={false}
          loadingLabel="Henter"
          emptyText="Her er ikke noget endnu"
          fillsHeight={false}
          pager={pager?.(kit, record, state.selectedIds.length)}
          {...props}
        />
      )}
    </Keep>
  );
}
