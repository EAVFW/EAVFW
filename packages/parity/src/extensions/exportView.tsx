import { RecordTable, useCommand } from '@eavfw/core';
import type { ListViewProps } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { GridViewerProps, OldApps } from '../oldUi/types/registrations';
import { post } from './post';

const makeOldView = ({ ModelDrivenGridViewer }: OldApps) =>
  function ExportView(props: GridViewerProps) {
    return (
      <ModelDrivenGridViewer
        {...props}
        commands={({ selection }) => [
          {
            key: 'export',
            text: 'Export',
            onClick: () =>
              void post('exports', { orders: selection.getSelection().map(({ id }) => id) }),
          },
        ]}
      />
    );
  };

function ExportView({ list }: ListViewProps) {
  useCommand({
    key: 'export',
    label: 'Export',
    onRun: () => void post('exports', { orders: list.selectedIds }),
  });
  return <RecordTable list={list} fillsHeight />;
}

/** The usual table on a page of the app's own, with one more command. */
export const exportView: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => apps.RegistereView('Export', makeOldView(apps)),
  extensions: { views: { Export: ExportView } },
};
