import type { IRecord } from '@eavfw/manifest';

const moment = (day: number): string => `2026-03-${String(day).padStart(2, '0')}T09:30:00Z`;

const makeRow = (id: string, name: string, day: number, values: object = {}): IRecord => ({
  id,
  name,
  ...values,
  ownerid: 'e1',
  createdbyid: 'e1',
  modifiedbyid: 'e1',
  createdon: moment(day),
  modifiedon: moment(day),
  rowversion: `AAAAAAAAB${day}=`,
});

/** New rows for each run, since the server changes them. */
export const makeTables = (): Record<string, IRecord[]> => ({
  Employees: [makeRow('e1', 'Ida Holm', 1)],
  Customers: [
    makeRow('c1', 'Birch Bikes', 1, { city: 'Aarhus' }),
    makeRow('c2', 'Alder Inn', 2, { city: 'Odense', notes: 'Rings first' }),
    makeRow('c3', 'Cedar School', 3),
  ],
  Orders: [
    makeRow('o1', 'New chain', 4, {
      customerid: 'c1',
      status: 0,
      received: moment(4),
      price: 249.5,
      parts: 1,
      paid: true,
    }),
    makeRow('o2', 'Brake pads', 5, { customerid: 'c1', status: 1, price: 180, parts: 2 }),
    makeRow('o3', 'Oven door', 6, { customerid: 'c2', status: 2, received: moment(6) }),
  ],
});

/** Enough orders for more than one page: `Order 1`, `Order 2` and so on. */
export const makeOrders = (count: number): IRecord[] =>
  Array.from({ length: count }, (_, index) =>
    makeRow(`n${index + 1}`, `Order ${index + 1}`, 1, { customerid: 'c1' }),
  );
