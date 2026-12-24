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
  commandsFollowRoles: 'A command with roles is hidden from those who do not have them.',
  startsAtOnce:
    'A workflow the server describes with an empty answer asks for nothing: it starts at once, ' +
    'without a dialog, and the page is shown anew.',
  workflowWithoutRecord:
    'A workflow above a list is started at an address of its own, as there is no record to run it ' +
    'for. Its payload is the same. The name and id of a record, and the trigger, are left out.',
  knownRecord:
    'A new record made in a list on a form belongs to the record of that form, so its lookup at ' +
    'it is not marked as one to fill in.',
  workflowsInOrder: 'A command that starts a workflow has its place by `data.order` as well.',
  commandsNeedCode: 'A command that no code answers to is reported, not shown.',
  actionFirst: 'In every dialog the button that does the work comes before the one that leaves.',
  standardFirst:
    'New, Save and Delete come before the commands of the app, unless `data.order` says otherwise.',
  tabCommands: 'The commands of a tab are there while it is open.',
  recordShownAnew: 'A command on a form can show the record anew.',
  listShownAnew: 'A command above a list can show the list anew.',
  limitsAreChecked: 'A text longer than the manifest allows is pointed out before it is sent.',
  wholeNumbers: 'A field for whole numbers asks for one, and saves nothing else.',
  oneOfSeveralIsShown: 'Of fields that exclude each other, only the one turned on last is on.',
  schemaFieldHasLabel: 'A field with a schema of its own has its label like the others.',
  everyKindOfField: 'A field of any type that can be written has a control.',
  plainControlInstead: 'A field whose control is not known gets the usual one for its type.',
  percentCanBeWritten: 'A share can be changed, and has its percent sign beside it.',
  oneKindAtATime: 'A lookup that can point at several kinds points at one record.',
  aboutNamesField: 'The button for a description names its field.',
  valuesOfTheRowAlone: 'Another choice in a table of its own is sent without the rest of the row.',
  columnsOfAnyKind: 'A column shows what is pointed at, wherever the lookup keeps it.',
  formsToChooseFrom: 'When a new record can be made with several forms, one is chosen first.',
  chosenRecordOpens: 'The record a lookup points at can be opened from it.',
  formPicker: 'The form picker shows the chosen form.',
  createCanBeOff: 'A lookup can say that nothing is created from it.',
  columnsInSections: 'A section can have columns of its own, with fields in them.',
  checkedBeforeSave: 'The checks of the app are made before a save, and stop it.',
  choiceNamesOnCards: 'A card shows the name of a choice, as a list does.',
  onlyValuesAreSent: 'New records in a list are sent with their values alone.',
  cardIsOneRecord: 'A command on a card is for the record of that card alone.',
  wizardFields: 'The fields of an entity can be filled in on a step of a wizard.',
  failedStepCanBeTriedAgain:
    'A step of a wizard whose workflow failed says why, and can be sent again.',
  buttonsRunTheirWorkflow:
    'A button of a wizard that names a workflow runs that one in place of the one of its step.',
  lastWordsAreShown: 'What the last workflow of a wizard says is shown when the wizard has closed.',
  saveCanBeHidden: 'The manifest can take Save off a form, as it can New and Delete.',
  failureIsTold: 'A command whose workflow failed says why, and can be run again.',
  undoneIsUnchanged: 'A change that is undone leaves nothing to save.',
  closingAsksFirst: 'Escape asks before it closes a dialog or a wizard with something filled in.',
  typedNameChangesNothing: 'A name typed in a lookup and not chosen leaves it as it was.',
  anythingCanBeSearched: 'Rows can be found by a text with quotes, `&`, `%` and `#` in it.',
  filesAreNotListed: 'A list leaves out a column of files, and says so.',
  deleteAsksFirst: 'Delete cannot be undone, so the new UI asks before it sends anything.',
} as const;

/**
 * In the old UI these are code of each app, and not in this repository: the expression engine, and
 * what goes around its pages. They have tests of the new UI alone.
 */
export const TESTED_IN_NEW_UI_ALONE = {
  'src/expressions/functions/functions.test.ts':
    'What the functions of expressions return, for texts, lists, numbers and base64.',
  'src/rules/findWarnings.test.ts': 'Which warnings there are about a value.',
  'src/formRules.browser.test.tsx':
    'Labels made by an expression, warnings at a field, and errors once the user has left it. ' +
    'Help that is kept in records. A field in two places, which takes columns in a section.',
  'src/layouts.browser.test.tsx':
    'What is around a page, the page of an area, the choice of an app, and waiting for the user.',
} as const;

export type DifferenceName = keyof typeof DIFFERENCES;

/** What the new UI does instead of what the scenario says about the old one. */
export interface Difference<T> {
  name: DifferenceName;
  instead: T;
}

export const differs = <T>(name: DifferenceName, instead: T): Difference<T> => ({ name, instead });
