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
  attributes: {
    Name: name,
    Country: attribute('Land', 'country', 'string'),
    Email: attribute('E-mail', 'email', { type: 'string', format: 'email' }),
    Site: attribute('Hjemmeside', 'site', { type: 'string', format: 'uri' }),
    Portrait: attribute('Portræt', 'portrait', 'binary'),
    ...common,
  },
  forms: {
    Main: {
      type: 'Main',
      layout: {
        tabs: {
          GENERAL: {
            title: 'Generelt',
            columns: { FIRST: { sections: { MAIN: {}, BOOKS: { title: 'Bøger' } } } },
          },
        },
      },
      columns: {
        Name: place('GENERAL', 'FIRST'),
        Country: place('GENERAL', 'FIRST'),
        Email: place('GENERAL', 'FIRST'),
        Site: place('GENERAL', 'FIRST'),
        Portrait: place('GENERAL', 'FIRST'),
      },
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
    Dialog: dialogForm({ City: place('ONLY', 'FIRST', { visible: '@isCapital()' }) }),
  },
};

const book = {
  ...entity('Book', 'Bog', 'Bøger', 5),
  attributes: {
    Name: name,
    Description: description,
    Author: lookup('Forfatter', 'authorid', 'Author', {
      forms: {
        Short: { type: 'Modal' },
        Main: {
          type: 'Main',
          ...place('GENERAL', 'FIRST', { section: 'BOOKS' }),
          ribbon: { new: { supportQuickCreate: true } },
        },
      },
    }),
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
    Quick: {
      ...dialogForm({ Description: place('ONLY', 'FIRST', { rows: 4 }) }),
      type: 'QuickCreate',
    },
  },
};

/** A book with a reader. Its record has the same id as the book. */
const audioBook = {
  ...entity('AudioBook', 'Lydbog', 'Lydbøger', 11),
  TPT: 'Book',
  attributes: { Reader: attribute('Indlæser', 'reader', 'string') },
  forms: {
    Main: {
      ...book.forms.Main,
      columns: { Name: place('GENERAL', 'FIRST'), Reader: place('GENERAL', 'FIRST') },
    },
  },
};

const reservation = entity('Reservation', 'Reservation', 'Reservationer', 9);

const loanPlace = { app: 'Library', area: 'Drift', group: 'Bibliotek' };

const loan = {
  ...entity('Loan', 'Udlån', 'Udlån', 6),
  sitemap: {
    all: { ...loanPlace, order: 6 },
    fees: { ...loanPlace, order: 12, title: 'Gebyrer', viewName: 'Fees' },
  },
  attributes: {
    Name: name,
    Book: lookup('Bog', 'bookid', 'Book', {
      required: true,
      forms: {
        Main: {
          type: 'Main',
          name: 'Main',
          ...place('LOANS', 'FIRST'),
          ribbon: { delete: { visible: false } },
        },
      },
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
      mobile: { columns: {} },
      columns: { Name: {}, Borrower: {}, Due: { sorted: 'descending' }, Status: {}, Fee: {} },
    },
    Fees: { title: 'Gebyrer', selection: false, columns: { Name: {}, Fee: {} } },
  },
};

/** Its list has no view, and an attribute that cannot be shown. */
const branch = {
  ...entity('Branch', 'Afdeling', 'Afdelinger', 1),
  attributes: { Name: name, Position: attribute('Placering', 'position', 'point'), ...common },
};

const SMALL = 'Forsamling';

/** Shows what an app can register: a control, a command and a panel. See `sampleExtensions.tsx`. */
const event = {
  ...entity('Event', 'Arrangement', 'Arrangementer', 10),
  attributes: {
    Name: name,
    Kind: attribute('Form', 'kind', 'string'),
    Stars: attribute('Stjerner', 'stars', 'integer'),
    Room: attribute('Lokale', 'room', 'string'),
    Starts: attribute('Begynder', 'starts', 'time'),
    About: attribute('Handler om', 'aboutid', {
      type: 'polylookup',
      inline: true,
      referenceTypes: ['Book', 'Author'],
    }),
    Book: lookup('Bog', 'bookid', 'Book'),
    Author: lookup('Forfatter', 'authorid', 'Author'),
    ...common,
  },
  forms: {
    Main: {
      type: 'Main',
      layout: { tabs: { GENERAL: { title: 'Generelt', columns: { FIRST: column } } } },
      ribbon: { plan: {} },
      columns: {
        Name: place('GENERAL', 'FIRST'),
        Kind: place('GENERAL', 'FIRST'),
        Room: place('GENERAL', 'FIRST', { visible: `@equals(formvalue('kind'), '${SMALL}')` }),
        Starts: place('GENERAL', 'FIRST'),
        About: place('GENERAL', 'FIRST'),
        Stars: place('GENERAL', 'FIRST', { control: 'Stars' }),
      },
    },
  },
  wizards: {
    Plan: {
      title: 'Planlæg arrangement',
      triggers: {
        planAhead: { visibleForForms: false, ribbon: { iconProps: { iconName: 'add' } } },
      },
      tabs: {
        WHAT: {
          title: 'Hvad',
          columns: {
            FIRST: {
              sections: {
                MAIN: { fields: { Name: {}, Kind: {} } },
                GUESTS: {
                  title: 'Gæster',
                  logicalName: 'guests',
                  schema: { properties: { count: { type: 'integer', title: 'Antal' } } },
                },
              },
            },
          },
        },
        CHECK: { title: 'Se efter', control: 'EventSummary' },
      },
    },
  },
};

/** Invented. A library, with books that have loans. */
export const sampleManifest = {
  apps: { Library: { title: 'Biblioteket' } },
  localization: { planAhead: { value: 'Planlæg' } },
  dashboards: {
    Today: { displayName: 'I dag', control: 'Today', sitemap: { ...loanPlace, order: 0 } },
  },
  errorMessages: { '1030': { 'in-use': 'Bruges stadig af {0} andre' } },
  entities: {
    Branch: branch,
    Shelf: entity('Shelf', 'Reol', 'Reoler', 2),
    Publisher: publisher,
    Author: author,
    Book: book,
    AudioBook: audioBook,
    Loan: loan,
    Borrower: entity('Borrower', 'Låner', 'Lånere', 7),
    Employee: entity('Employee', 'Medarbejder', 'Medarbejdere', 8),
    Reservation: {
      ...reservation,
      attributes: {
        ...reservation.attributes,
        AudioBook: lookup('Lydbog', 'audiobookid', 'AudioBook', {
          split: true,
          forms: { Main: { type: 'Main', ...place('LOANS', 'FIRST') } },
        }),
      },
    },
    Event: event,
  },
} as unknown as ManifestDefinition;
