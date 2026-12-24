/** For workflows that a command starts. */
export interface WorkflowTexts {
  start: string;
  done: (title: string) => string;
  failed: (title: string) => string;
  /** It is still running when nobody waits any longer. */
  tooSlow: string;
}

export const englishWorkflow: WorkflowTexts = {
  start: 'Start',
  done: (title) => `${title}: done`,
  failed: (title) => `${title}: failed`,
  tooSlow: 'It is still running. Look again later.',
};

export const danishWorkflow: WorkflowTexts = {
  start: 'Start',
  done: (title) => `${title}: færdig`,
  failed: (title) => `${title}: mislykkedes`,
  tooSlow: 'Den kører stadig. Se igen senere.',
};
