/** What an app builds on, when it is loaded. `apps.d.ts` and `forms.d.ts` describe it. */
export type OldApps = typeof import('@eavfw/apps') &
  Pick<typeof import('@eavfw/forms'), 'useEAVForm'> &
  Pick<typeof import('@eavfw/utils'), 'runWorkflow'>;

export type { GridViewerProps } from '@eavfw/apps';

/** Does what the start files of an app do with its own controls, commands and so on. */
export type RegisterInOldUi = (apps: OldApps) => void;
