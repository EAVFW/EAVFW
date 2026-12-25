import { useMemo } from 'react';
import type { PropsWithChildren } from 'react';
import { ModelDrivenGridViewerSelectedContext, ModelDrivenViewContextProvider } from '@eavfw/apps';
import { useCurrentList } from '@eavfw/core';
import type { CurrentList } from '@eavfw/core';
import type { IRecord } from '@eavfw/manifest';
import { Selection } from '@fluentui/react';
import type { IObjectWithKey } from '@fluentui/react';

type Row = Partial<IRecord> & IObjectWithKey;

const doNothing = () => undefined;

function makeSelection(list: CurrentList | null): Selection<Row> {
  const selection = new Selection<Row>({ getKey: ({ id }) => String(id) });
  const { entityName = '', records = [], selectedIds = [] } = list ?? {};
  selection.setItems(
    records.map((record) => ({ entityName, ...record })),
    true,
  );
  for (const id of selectedIds) selection.setKeySelected(id, true, false);
  return selection;
}

/** Old code draws again when this text changes. */
function describe(selection: Selection<Row>): string {
  const [first, ...others] = selection.getSelection();
  if (!first) return 'No items selected';
  if (others.length > 0) return `${others.length + 1} items selected`;
  return `1 item selected: ${String(first.name)}`;
}

/** Answers `useSelectionContext` and `useModelDrivenViewContext`, also where there is no list. */
export function OldListContexts({ children }: PropsWithChildren) {
  const list = useCurrentList();
  const value = useMemo(() => {
    const selection = makeSelection(list);
    return { selection, selectionDetails: describe(selection), setSelection: doNothing };
  }, [list]);
  const reload = list?.reload;
  const mutate = useMemo(() => () => void reload?.(), [reload]);
  return (
    <ModelDrivenGridViewerSelectedContext.Provider value={value}>
      <ModelDrivenViewContextProvider mutate={mutate}>{children}</ModelDrivenViewContextProvider>
    </ModelDrivenGridViewerSelectedContext.Provider>
  );
}
