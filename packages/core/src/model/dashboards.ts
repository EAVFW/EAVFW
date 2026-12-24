import { getControlName } from './controlName';
import type { EntityModel } from './EntityModel';
import { localize } from './EntityModel';
import type { Settings } from './types';

export interface DashboardModel {
  title: string;
  /** The panel that draws it: its `control`, or one named as the dashboard itself. */
  panelName: string;
  settings: Settings;
}

export const getPanelName = (key: string, settings: Settings): string =>
  getControlName(settings) ?? key;

export function getDashboard(model: EntityModel, key: string): DashboardModel {
  const settings = model.manifest.dashboards?.[key] ?? {};
  return {
    title: localize(settings, 'displayName', model.locale) ?? key,
    panelName: getPanelName(key, settings),
    settings,
  };
}
