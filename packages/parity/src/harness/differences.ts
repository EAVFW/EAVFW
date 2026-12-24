/**
 * Where the new UI is meant to differ from `@eavfw/apps`, and why. A scenario that meets one names
 * it and says what the new UI does instead. It fails if the two are in fact the same.
 */
export const DIFFERENCES = {
  appLanguage: 'What the app says is in the language of the app.',
  canStay: 'The question about unsaved changes can be answered with staying.',
  datesCanBeEmpty: 'Rows can be found by whether a date is filled in.',
  dialogCreatesAtOnce: 'What is made for a lookup is chosen the first time it is saved.',
  emptyPager: 'Without rows the numbers below a list start at 0.',
  numbersInLanguage: 'A number in a form is written as in the language of the app.',
  requiredFirst: 'Empty required fields are pointed out before anything is sent.',
  selectedCount: 'The number of selected rows is counted.',
  chosenNameShown: 'A lookup shows the name of the chosen record, also after a search.',
  choicesByName: 'The choices of a lookup are in the order of their names.',
  errorsAtFields: 'Errors from the server are shown, at the field they are about.',
  savesOnlyChanges:
    'A save sends the changed values alone, so it does not undo what others changed meanwhile.',
  deleteAsksFirst: 'Delete cannot be undone, so the new UI asks before it sends anything.',
} as const;

export type DifferenceName = keyof typeof DIFFERENCES;

/** What the new UI does instead of what the scenario says about the old one. */
export interface Difference<T> {
  name: DifferenceName;
  instead: T;
}

export const differs = <T>(name: DifferenceName, instead: T): Difference<T> => ({ name, instead });
