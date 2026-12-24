/** Habits an app may choose. Independent of the kit (ADR-0011). */
export interface Preset {
  rowsPerPage: number;
  /** Enter opens the focused row in both. */
  openRowOn: 'click' | 'doubleClick';
  /** False: a click on a column header opens the column panel instead. */
  headerClickSorts: boolean;
  showListTitle: boolean;
  showListSearch: boolean;
  /** A list of an entity without a view also shows the key and the row version. */
  showSystemColumns: boolean;
  /** `fixed`: `DD-MM-YYYY HH:MM:SS` and raw values. `local`: the way the app's language writes it. */
  cellFormat: 'fixed' | 'local';
  /** Built-in words in commands, pager and column panel. Words from the manifest win. */
  commandWords: 'english' | 'app';
  /** What an entity without a form shows. */
  defaultForm: 'allAttributes' | 'editableAttributes';
  sectionTitles: boolean;
  /** An empty choice says that there is something to choose. */
  showChoiceHint: boolean;
}

/** What apps built on `@eavfw/apps` are used to. */
export const classicPreset: Preset = {
  rowsPerPage: 100,
  openRowOn: 'doubleClick',
  headerClickSorts: false,
  showListTitle: false,
  showListSearch: false,
  showSystemColumns: true,
  cellFormat: 'fixed',
  commandWords: 'english',
  defaultForm: 'allAttributes',
  sectionTitles: false,
  showChoiceHint: false,
};

export const modernPreset: Preset = {
  rowsPerPage: 25,
  openRowOn: 'click',
  headerClickSorts: true,
  showListTitle: true,
  showListSearch: true,
  showSystemColumns: false,
  cellFormat: 'local',
  commandWords: 'app',
  defaultForm: 'editableAttributes',
  sectionTitles: true,
  showChoiceHint: true,
};
