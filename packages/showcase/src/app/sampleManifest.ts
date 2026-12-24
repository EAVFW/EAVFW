import type { ManifestDefinition } from '@eavfw/manifest';

const attribute = (displayName: string, logicalName: string, type: unknown, rest: object = {}) => ({
  logicalName,
  schemaName: logicalName,
  displayName,
  type,
  ...rest,
});

const lookup = (displayName: string, logicalName: string, referenceType: string, rest = {}) =>
  attribute(displayName, logicalName, { type: 'lookup', referenceType, ...rest });

/** What every record has. The server fills most of it in. */
const common = {
  Id: attribute('Id', 'id', 'guid', { isPrimaryKey: true }),
  'Modified On': attribute('Ændret', 'modifiedon', 'datetime', { readonly: true }),
  'Created On': attribute('Oprettet', 'createdon', 'datetime', { readonly: true }),
  Owner: lookup('Ejer', 'ownerid', 'Employee', { required: true }),
  'Modified By': lookup('Ændret af', 'modifiedbyid', 'Employee'),
  'Created By': lookup('Oprettet af', 'createdbyid', 'Employee'),
  'Row Version': attribute('Row Version', 'rowversion', 'binary', { isRowVersion: true }),
};

const name = attribute(
  'Navn',
  'name',
  { type: 'string', required: true },
  { isPrimaryField: true },
);
const description = attribute('Beskrivelse', 'description', { type: 'MultilineText' });

const entity = (key: string, displayName: string, pluralName: string, order: number) => ({
  logicalName: key.toLowerCase(),
  schemaName: key,
  collectionSchemaName: `${key}s`,
  displayName,
  pluralName,
  sitemap: { app: 'Library', area: 'Drift', group: 'Bibliotek', order },
  attributes: { Name: name, ...common } as Record<string, object>,
});

const place = (tab: string, column: string, more: object = {}) => ({
  tab,
  column,
  section: 'MAIN',
  ...more,
});

const column = { sections: { MAIN: {} } };

const dialogForm = (columns: object, more: object = {}) => ({
  type: 'Modal',
  layout: { tabs: { ONLY: { title: 'Generelt', columns: { FIRST: column } } } },
  columns: { Name: place('ONLY', 'FIRST'), ...columns },
  ...more,
});

/** Has two forms for dialogs. The lookup on a book names the short one. */
const author = {
  ...entity('Author', 'Forfatter', 'Forfattere', 4),
  attributes: { Name: name, Country: attribute('Land', 'country', 'string'), ...common },
  forms: {
    Main: {
      type: 'Main',
      layout: { tabs: { GENERAL: { title: 'Generelt', columns: { FIRST: column } } } },
      columns: { Name: place('GENERAL', 'FIRST'), Country: place('GENERAL', 'FIRST') },
    },
    Full: dialogForm({ Country: place('ONLY', 'FIRST') }),
    Short: dialogForm({}, { buttons: { save: { text: 'Tilføj' }, cancel: { text: 'Fortryd' } } }),
  },
};

/** Its form for dialogs asks for something the core does not do yet, and says so. */
const publisher = {
  ...entity('Publisher', 'Forlag', 'Forlag', 3),
  attributes: { Name: name, City: attribute('By', 'city', 'string'), ...common },
  forms: {
    Main: {
      type: 'Main',
      layout: { tabs: { GENERAL: { title: 'Generelt', columns: { FIRST: column } } } },
      columns: { Name: place('GENERAL', 'FIRST'), City: place('GENERAL', 'FIRST') },
    },
    Dialog: dialogForm({ City: place('ONLY', 'FIRST', { visible: '@equals(1, 1)' }) }),
  },
};

const book = {
  ...entity('Book', 'Bog', 'Bøger', 5),
  attributes: {
    Name: name,
    Description: description,
    Author: lookup('Forfatter', 'authorid', 'Author', { forms: { Short: { type: 'Modal' } } }),
    Publisher: lookup('Forlag', 'publisherid', 'Publisher'),
    Registered: attribute('Registreret', 'registered', 'date', { readonly: true }),
    Counted: attribute('Senest optalt', 'counted', 'datetime', { readonly: true }),
    ...common,
  },
  forms: {
    Main: {
      type: 'Main',
      name: 'Main',
      layout: {
        tabs: {
          GENERAL: {
            title: 'Generelt',
            columns: {
              FIRST: { sections: { MAIN: { title: 'Om bogen' } } },
              SECOND: { sections: { MAIN: { title: 'Udgivelse' } } },
            },
          },
          LOANS: { title: 'Udlån', visibleOnCreate: false, columns: { FIRST: column } },
        },
      },
      columns: {
        Name: place('GENERAL', 'FIRST'),
        Description: place('GENERAL', 'FIRST', { label: false, rows: 4 }),
        Author: place('GENERAL', 'SECOND'),
        Publisher: place('GENERAL', 'SECOND'),
        Registered: place('GENERAL', 'SECOND'),
        Counted: place('GENERAL', 'SECOND'),
      },
    },
  },
};

const loan = {
  ...entity('Loan', 'Udlån', 'Udlån', 6),
  attributes: {
    Name: name,
    Book: lookup('Bog', 'bookid', 'Book', {
      required: true,
      forms: { Main: { type: 'Main', name: 'Main', ...place('LOANS', 'FIRST') } },
    }),
    Borrower: lookup('Låner', 'borrowerid', 'Borrower', { required: true }),
    Due: attribute('Afleveres', 'due', 'date'),
    Days: attribute('Dage', 'days', 'integer'),
    Fee: attribute('Gebyr', 'fee', 'decimal'),
    Status: attribute('Status', 'status', {
      type: 'choice',
      options: { Udlånt: 0, Afleveret: 1, 'For sent': 2 },
    }),
    Reminded: attribute('Påmindet', 'reminded', 'boolean'),
    ...common,
  },
  views: {
    All: {
      title: 'Alle udlån',
      columns: { Name: {}, Borrower: {}, Due: { sorted: 'descending' }, Status: {}, Fee: {} },
    },
  },
};

/** Invented. A library, with books that have loans. */
export const sampleManifest = {
  apps: { Library: { title: 'Biblioteket' } },
  errorMessages: {},
  entities: {
    Branch: entity('Branch', 'Afdeling', 'Afdelinger', 1),
    Shelf: entity('Shelf', 'Reol', 'Reoler', 2),
    Publisher: publisher,
    Author: author,
    Book: book,
    Loan: loan,
    Borrower: entity('Borrower', 'Låner', 'Lånere', 7),
    Employee: entity('Employee', 'Medarbejder', 'Medarbejdere', 8),
    Reservation: entity('Reservation', 'Reservation', 'Reservationer', 9),
    Event: entity('Event', 'Arrangement', 'Arrangementer', 10),
  },
} as unknown as ManifestDefinition;
