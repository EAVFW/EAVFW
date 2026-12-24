/** Words in and around the fields of a form. */
export interface FieldTexts {
  /** Beside a field with something to open: a record, an address or a page. */
  open: (what: string) => string;
  writeTo: (address: string) => string;
  call: (number: string) => string;
  /** Chooses what a lookup points at, when that can be several kinds of record. */
  kindOf: (label: string) => string;
  /** Above the forms to choose between for a new record. */
  chooseForm: string;
  file: string;
  chooseFile: string;
  removeFile: string;
}

export const englishFields: FieldTexts = {
  open: (what) => `Open ${what}`,
  writeTo: (address) => `Write to ${address}`,
  call: (number) => `Call ${number}`,
  kindOf: (label) => `${label}: type`,
  chooseForm: 'What do you want to create?',
  file: 'File',
  chooseFile: 'Choose file',
  removeFile: 'Remove file',
};

export const danishFields: FieldTexts = {
  open: (what) => `Åbn ${what}`,
  writeTo: (address) => `Skriv til ${address}`,
  call: (number) => `Ring til ${number}`,
  kindOf: (label) => `${label}: type`,
  chooseForm: 'Hvad vil du oprette?',
  file: 'Fil',
  chooseFile: 'Vælg fil',
  removeFile: 'Fjern fil',
};
