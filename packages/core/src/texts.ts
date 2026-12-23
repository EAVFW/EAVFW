export interface Texts {
  save: string;
  saving: string;
  saved: string;
  create: string;
  newRecord: (entity: string) => string;
  search: (entities: string) => string;
  empty: string;
  loading: string;
  required: string;
  notSaved: string;
  notLoaded: string;
  unsupported: string;
  missingControl: string;
  saveFirst: string;
  yes: string;
  no: string;
  choose: string;
  clear: string;
  previous: string;
  next: string;
  of: string;
  menu: string;
}

const english: Texts = {
  save: 'Save',
  saving: 'Saving…',
  saved: 'Saved',
  create: 'New',
  newRecord: (entity) => `New ${entity.toLowerCase()}`,
  search: (entities) => `Search ${entities.toLowerCase()}`,
  empty: 'Nothing here yet',
  loading: 'Loading…',
  required: 'Fill in this field',
  notSaved: 'The record was not saved',
  notLoaded: 'Could not load the data',
  unsupported: 'This form uses features that are not supported yet',
  missingControl: 'No control is registered for',
  saveFirst: 'Save the record first, then you can add related records.',
  yes: 'Yes',
  no: 'No',
  choose: 'Choose…',
  clear: 'Clear',
  previous: 'Previous',
  next: 'Next',
  of: 'of',
  menu: 'Menu',
};

const danish: Texts = {
  save: 'Gem',
  saving: 'Gemmer…',
  saved: 'Gemt',
  create: 'Opret',
  newRecord: (entity) => `Opret ${entity.toLowerCase()}`,
  search: (entities) => `Søg i ${entities.toLowerCase()}`,
  empty: 'Her er ikke noget endnu',
  loading: 'Henter…',
  required: 'Udfyld feltet',
  notSaved: 'Posten blev ikke gemt',
  notLoaded: 'Data kunne ikke hentes',
  unsupported: 'Formularen bruger noget, der ikke er understøttet endnu',
  missingControl: 'Der er ikke registreret en kontrol til',
  saveFirst: 'Gem posten først, så kan du tilføje relaterede poster.',
  yes: 'Ja',
  no: 'Nej',
  choose: 'Vælg…',
  clear: 'Ryd',
  previous: 'Forrige',
  next: 'Næste',
  of: 'af',
  menu: 'Menu',
};

export const getTexts = (locale: string): Texts => (locale === '1030' ? danish : english);
