import type { Preset } from './preset';

/** Commands, pager and column panel. Their language follows `Preset.commandWords`. */
export interface CommandTexts {
  commands: string;
  moreCommands: string;
  back: string;
  create: string;
  createOf: (entity: string) => string;
  save: string;
  saveOptions: string;
  saveAndClose: string;
  delete: string;

  pageSummary: (first: number, last: number, total: number, selected: number) => string;
  page: (page: number) => string;
  firstPage: string;
  previousPage: string;
  nextPage: string;

  filter: string;
  filterColumn: (column: string) => string;
  sortAscending: string;
  sortDescending: string;
  operator: string;
  equals: string;
  contains: string;
  onDay: string;
  isEmpty: string;
  isNotEmpty: string;
  value: string;
  apply: string;
  clearFilter: string;
}

export interface Texts {
  commands: CommandTexts;

  home: string;
  openProfile: (name: string) => string;
  profile: string;
  signOut: string;
  navigation: string;
  toggleNavigation: string;
  expandNavigation: string;
  collapseNavigation: string;
  area: string;

  close: string;
  cancel: string;
  yes: string;
  no: string;
  loading: string;
  notLoaded: string;

  view: string;
  search: (entities: string) => string;
  noRecords: string;
  noAccess: string;
  unnamed: string;
  selectAll: string;
  selectRecord: (record: string) => string;
  filtered: string;
  deleteTitle: (count: number) => string;
  deleteText: string;
  notDeleted: (count: number) => string;

  newRecord: (entity: string) => string;
  saved: string;
  notSaved: string;
  required: string;
  notANumber: string;
  notAWholeNumber: string;
  calculatedOnSave: string;
  about: (attribute: string) => string;
  tabHasErrors: string;
  tabAfterSave: string;
  saveFirst: string;

  choose: string;
  clear: string;
  noMatches: string;
  createRecord: string;

  openCalendar: string;
  today: string;
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;

  leaveTitle: string;
  leaveText: string;
  saveAndContinue: string;
  leave: string;
  stay: string;

  unsupported: string;
  missingControl: (control: string) => string;
}

const englishCommands: CommandTexts = {
  commands: 'Commands',
  moreCommands: 'More commands',
  back: 'Back',
  create: 'New',
  createOf: (entity) => `New ${entity}`,
  save: 'Save',
  saveOptions: 'More ways to save',
  saveAndClose: 'Save and Close',
  delete: 'Delete',

  pageSummary: (first, last, total, selected) =>
    `${first} - ${last} of ${total} (${selected} selected)`,
  page: (page) => `Page ${page}`,
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',

  filter: 'Filter',
  filterColumn: (column) => `Filter ${column}`,
  sortAscending: 'A to Z',
  sortDescending: 'Z to A',
  operator: 'Condition',
  equals: 'Equals',
  contains: 'Contains',
  onDay: 'On this day',
  isEmpty: 'Is empty',
  isNotEmpty: 'Is not empty',
  value: 'Value',
  apply: 'Apply',
  clearFilter: 'Clear',
};

const danishCommands: CommandTexts = {
  commands: 'Kommandoer',
  moreCommands: 'Flere kommandoer',
  back: 'Tilbage',
  create: 'Opret',
  createOf: (entity) => `Opret ${entity}`,
  save: 'Gem',
  saveOptions: 'Flere måder at gemme på',
  saveAndClose: 'Gem og luk',
  delete: 'Slet',

  pageSummary: (first, last, total, selected) =>
    `${first} - ${last} af ${total} (${selected} valgt)`,
  page: (page) => `Side ${page}`,
  firstPage: 'Første side',
  previousPage: 'Forrige side',
  nextPage: 'Næste side',

  filter: 'Filter',
  filterColumn: (column) => `Filtrer ${column}`,
  sortAscending: 'A til Å',
  sortDescending: 'Å til A',
  operator: 'Betingelse',
  equals: 'Er lig med',
  contains: 'Indeholder',
  onDay: 'På denne dag',
  isEmpty: 'Er tom',
  isNotEmpty: 'Er ikke tom',
  value: 'Værdi',
  apply: 'Anvend',
  clearFilter: 'Ryd',
};

const english: Texts = {
  commands: englishCommands,

  home: 'Home',
  openProfile: (name) => `Open profile for ${name}`,
  profile: 'User profile',
  signOut: 'Sign out',
  navigation: 'Navigation',
  toggleNavigation: 'Show or hide navigation',
  expandNavigation: 'Expand navigation',
  collapseNavigation: 'Collapse navigation',
  area: 'Area',

  close: 'Close',
  cancel: 'Cancel',
  yes: 'Yes',
  no: 'No',
  loading: 'Loading…',
  notLoaded: 'Could not load the data',

  view: 'View',
  search: (entities) => `Search ${entities.toLowerCase()}`,
  noRecords: 'Nothing here yet',
  noAccess: 'You do not have access to this list',
  unnamed: '<no name>',
  selectAll: 'Select all',
  selectRecord: (record) => `Select ${record}`,
  filtered: 'Filtered',
  deleteTitle: (count) => (count === 1 ? 'Delete 1 record?' : `Delete ${count} records?`),
  deleteText: 'This cannot be undone.',
  notDeleted: (count) =>
    count === 1 ? '1 record was not deleted' : `${count} records were not deleted`,

  newRecord: (entity) => `New ${entity.toLowerCase()}`,
  saved: 'Saved',
  notSaved: 'The record was not saved',
  required: 'Fill in this field',
  notANumber: 'Enter a number',
  notAWholeNumber: 'Enter a whole number',
  calculatedOnSave: 'Calculated when you save',
  about: (attribute) => `About ${attribute}`,
  tabHasErrors: 'Has errors',
  tabAfterSave: 'Available after saving',
  saveFirst: 'Save the record first, then you can add related records.',

  choose: 'Choose…',
  clear: 'Clear',
  noMatches: 'No matches',
  createRecord: 'New',

  openCalendar: 'Open calendar',
  today: 'Go to today',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',

  leaveTitle: 'Your changes are not saved',
  leaveText: 'Do you want to save your changes before you leave this page?',
  saveAndContinue: 'Save and continue',
  leave: 'Leave page',
  stay: 'Stay here',

  unsupported: 'This page uses features that are not supported yet',
  missingControl: (control) => `No control is registered for ${control}`,
};

const danish: Texts = {
  commands: danishCommands,

  home: 'Hjem',
  openProfile: (name) => `Åbn profil for ${name}`,
  profile: 'Brugerprofil',
  signOut: 'Log ud',
  navigation: 'Navigation',
  toggleNavigation: 'Vis eller skjul navigationen',
  expandNavigation: 'Fold navigationen ud',
  collapseNavigation: 'Fold navigationen sammen',
  area: 'Område',

  close: 'Luk',
  cancel: 'Annuller',
  yes: 'Ja',
  no: 'Nej',
  loading: 'Henter…',
  notLoaded: 'Data kunne ikke hentes',

  view: 'Visning',
  search: (entities) => `Søg i ${entities.toLowerCase()}`,
  noRecords: 'Her er ikke noget endnu',
  noAccess: 'Du har ikke adgang til denne liste',
  unnamed: '<ingen navn>',
  selectAll: 'Vælg alle',
  selectRecord: (record) => `Vælg ${record}`,
  filtered: 'Filtreret',
  deleteTitle: (count) => (count === 1 ? 'Slet 1 post?' : `Slet ${count} poster?`),
  deleteText: 'Det kan ikke fortrydes.',
  notDeleted: (count) =>
    count === 1 ? '1 post blev ikke slettet' : `${count} poster blev ikke slettet`,

  newRecord: (entity) => `Opret ${entity.toLowerCase()}`,
  saved: 'Gemt',
  notSaved: 'Posten blev ikke gemt',
  required: 'Udfyld feltet',
  notANumber: 'Skriv et tal',
  notAWholeNumber: 'Skriv et helt tal',
  calculatedOnSave: 'Beregnes automatisk ved gem',
  about: (attribute) => `Om ${attribute}`,
  tabHasErrors: 'Har fejl',
  tabAfterSave: 'Kan åbnes, når posten er gemt',
  saveFirst: 'Gem posten først, så kan du tilføje relaterede poster.',

  choose: 'Vælg…',
  clear: 'Ryd',
  noMatches: 'Ingen fundet',
  createRecord: 'Opret',

  openCalendar: 'Åbn kalender',
  today: 'Gå til i dag',
  previousMonth: 'Forrige måned',
  nextMonth: 'Næste måned',
  previousYear: 'Forrige år',
  nextYear: 'Næste år',

  leaveTitle: 'Data er ikke gemt',
  leaveText: 'Vil du gemme dine ændringer, før du forlader siden?',
  saveAndContinue: 'Gem og fortsæt',
  leave: 'Forlad siden',
  stay: 'Bliv her',

  unsupported: 'Siden bruger noget, der ikke er understøttet endnu',
  missingControl: (control) => `Der er ikke registreret en kontrol til ${control}`,
};

/** @param locale - Windows LCID as used in the manifest. Danish for `1030`, otherwise English. */
export function getTexts(locale: string, commandWords: Preset['commandWords']): Texts {
  const texts = locale === '1030' ? danish : english;
  return commandWords === 'english' ? { ...texts, commands: englishCommands } : texts;
}
