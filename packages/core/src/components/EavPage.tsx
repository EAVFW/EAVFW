import type { ReactNode } from 'react';

import { useEav } from '../EavProvider';
import { DEFAULT_LAYOUT, Layout } from '../layouts/layouts';
import { AreaPage } from '../panels/AreaPage';
import { DashboardPage } from '../panels/DashboardPage';
import { RecordForm } from './RecordForm';
import { RecordList } from './RecordList';

export interface EavPageProps {
  /** Leave out on the start page. */
  entityName?: string;
  /** `new` for a record that does not exist yet. Leave out for the list. */
  recordId?: string;
  viewName?: string;
  /** Key under `dashboards` in the manifest. */
  dashboardName?: string;
  /** Around the page, by name: one of the app's `layouts` or of the core's. */
  layout?: string;
  /** A page of the app's own, instead of one from the manifest. */
  children?: ReactNode;
}

/** What an address shows, in its layout. Keep it mounted between them. */
export function EavPage({ layout = DEFAULT_LAYOUT, children, ...page }: EavPageProps) {
  return <Layout name={layout}>{children ?? <ManifestPage {...page} />}</Layout>;
}

function ManifestPage({ entityName, recordId, viewName, dashboardName }: EavPageProps) {
  const { area, kit, model, texts } = useEav();
  if (dashboardName) return <DashboardPage dashboardName={dashboardName} />;
  if (!entityName) return area ? <AreaPage area={area} /> : null;
  // An old link, or an entity that has been taken out of the manifest.
  if (!model.find(entityName)) {
    return <kit.Message intent="warning" title={texts.failures.notFound} close={null} />;
  }
  if (!recordId) return <RecordList entityName={entityName} viewName={viewName} />;
  return (
    <RecordForm entityName={entityName} recordId={recordId === 'new' ? undefined : recordId} />
  );
}
