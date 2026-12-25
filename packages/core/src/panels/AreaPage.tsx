import { useEav } from '../EavProvider';
import { buildNavigation } from '../model/navigationModel';
import { DashboardPage } from './DashboardPage';

/** The first page of an area: its first dashboard. */
export function AreaPage({ area }: { area: string }) {
  const { kit, model, user, texts } = useEav();
  const { groups } = buildNavigation(model, { area, user });
  const first = groups.flatMap(({ items }) => items).find(({ dashboardName }) => dashboardName);
  if (first?.dashboardName) return <DashboardPage dashboardName={first.dashboardName} />;
  return <kit.Message intent="info" title={texts.noDashboard} close={null} />;
}
