export interface WizardTexts {
  steps: string;
  next: string;
  finish: string;
  /** Read out after the title of a step that is done. */
  done: string;
  leaveTitle: string;
  leaveText: string;
  /** Title and text while the next step gets ready. */
  moment: string;
  working: string;
  /** In place of `working` when it takes long, longer and very long. */
  stillWorking: [string, string, string];
  /** Title of a step that could not go on. */
  failed: string;
  details: string;
}

export const englishWizard: WizardTexts = {
  steps: 'Steps',
  next: 'Next',
  finish: 'Finish',
  done: 'Done',
  leaveTitle: 'You are not finished',
  leaveText: 'What you have filled in is lost if you close now.',
  moment: 'One moment',
  working: 'Working on it.',
  stillWorking: [
    'Still working.',
    'Sorry, it is taking longer than expected.',
    'Still working. Sorry to keep you waiting.',
  ],
  failed: 'It did not work',
  details: 'Show details',
};

export const danishWizard: WizardTexts = {
  steps: 'Trin',
  next: 'Næste',
  finish: 'Afslut',
  done: 'Udført',
  leaveTitle: 'Du er ikke færdig',
  leaveText: 'Det, du har udfyldt, går tabt, hvis du lukker nu.',
  moment: 'Et øjeblik',
  working: 'Vi arbejder på det.',
  stillWorking: [
    'Vi arbejder stadig.',
    'Undskyld, det tager længere tid end ventet.',
    'Vi arbejder stadig. Undskyld ventetiden.',
  ],
  failed: 'Det lykkedes ikke',
  details: 'Vis detaljer',
};
