export interface WizardTexts {
  steps: string;
  next: string;
  finish: string;
  /** Read out after the title of a step that is done. */
  done: string;
  leaveTitle: string;
  leaveText: string;
}

export const englishWizard: WizardTexts = {
  steps: 'Steps',
  next: 'Next',
  finish: 'Finish',
  done: 'Done',
  leaveTitle: 'You are not finished',
  leaveText: 'What you have filled in is lost if you close now.',
};

export const danishWizard: WizardTexts = {
  steps: 'Trin',
  next: 'Næste',
  finish: 'Afslut',
  done: 'Udført',
  leaveTitle: 'Du er ikke færdig',
  leaveText: 'Det, du har udfyldt, går tabt, hvis du lukker nu.',
};
