import type { IRecord } from '@eavfw/manifest';

const SUBJECTS = ['Havet', 'Fyret', 'Haven', 'Broen', 'Vinteren', 'Skoven', 'Markedet', 'Øen'];
const KINDS = ['En roman', 'Digte', 'En rejsebog', 'Noveller', 'En krimi', 'Erindringer'];

const minutesAfter = (minutes: number): string =>
  new Date(Date.UTC(2026, 0, 5, 8, minutes * 37)).toISOString();

const record = (id: string, name: string, index: number, more: object = {}): IRecord =>
  ({
    id,
    name,
    createdon: minutesAfter(index),
    modifiedon: minutesAfter(index * 2 + 1),
    ownerid: 'employee-1',
    createdbyid: 'employee-1',
    modifiedbyid: index % 3 === 0 ? 'employee-2' : 'employee-1',
    ...more,
  }) as IRecord;

const book = (index: number): IRecord => {
  const subject = SUBJECTS[index % SUBJECTS.length];
  const kind = KINDS[index % KINDS.length];
  return record(`book-${index + 1}`, `${subject} bind ${index + 1}`, index, {
    description: index % 4 === 3 ? null : `${kind} om ${subject.toLowerCase()} og dem, der bor der`,
  });
};

const loan = (index: number): IRecord =>
  record(`loan-${index + 1}`, `Udlån ${1001 + index}`, index, {
    bookid: `book-${(index % 12) + 1}`,
    borrowerid: `borrower-${(index % 3) + 1}`,
    due: `2026-02-${String((index % 27) + 1).padStart(2, '0')}`,
    days: 14 + index,
    fee: index * 2.5,
    status: index % 3,
    reminded: index % 2 === 0,
  });

const named = (prefix: string, names: string[]): IRecord[] =>
  names.map((name, index) => record(`${prefix}-${index + 1}`, name, index));

/** Invented records for `sampleManifest`. New ones each time, since the server changes them. */
export const makeSampleTables = (): Record<string, IRecord[]> => ({
  Books: Array.from({ length: 130 }, (_, index) => book(index)),
  Loans: Array.from({ length: 30 }, (_, index) => loan(index)),
  Borrowers: named('borrower', ['Mikkel Lund', 'Anders Berg', 'Sofie Dahl']),
  Employees: named('employee', ['Demo Admin', 'System']),
  AudioBooks: [
    { ...book(0), reader: 'Sofie Dahl' },
    { ...book(1), reader: 'Anders Berg' },
  ] as IRecord[],
  Shelfs: named('shelf', ['Reol 1', '']),
  Branchs: named('branch', ['Hovedbiblioteket', 'Havnen']),
  Events: [
    record('event-1', 'Oplæsning', 0, {
      kind: 'Foredrag',
      stars: 2,
      starts: '19:30:00',
      aboutid: 'author-1',
      authorid: 'author-1',
    }),
  ],
  Authors: [
    record('author-1', 'Karen Holm', 0, {
      email: 'karen@forfatter.test',
      site: 'https://karen.test/',
    }),
    record('author-2', 'Jens Vang', 1),
  ],
});
