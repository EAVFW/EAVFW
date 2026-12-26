import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import { PageInfoContext } from '../hooks/useAppInfo';
import { getDashboard } from '../model/dashboards';
import { usePageContent } from '../useSession';
import { PanelSlot } from './PanelSlot';

/** A dashboard of the manifest, drawn by the panel the app has registered for it. */
export function DashboardPage({ dashboardName }: { dashboardName: string }) {
  const { kit, model } = useEav();
  const { title, panelName, settings } = getDashboard(model, dashboardName);
  const info = useMemo(
    () => ({ entityName: null, recordId: null, viewName: null, dashboardName }),
    [dashboardName],
  );
  usePageContent(
    useMemo(
      () => ({
        ...info,
        title,
        commands: [],
        header: <kit.PageHeader title={title} subtitle={null} isTitleHidden />,
        messages: null,
        contentFillsHeight: false,
        isBusy: false,
        unsaved: null,
      }),
      [info, kit, title],
    ),
  );
  return (
    <PageInfoContext.Provider value={info}>
      <PanelSlot name={panelName} place="dashboard" settings={settings} entityName={null} />
    </PageInfoContext.Provider>
  );
}
