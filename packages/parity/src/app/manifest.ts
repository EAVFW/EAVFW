import type { ManifestDefinition } from '@eavfw/manifest';

import { attribute, attributes, defineEntity, lookup, nameOf, place, tab } from './defineEntity';

const employee = defineEntity('Employee', 'Employees', {
  sitemap: { app: 'Workshop', area: 'Office', group: 'People' },
  attributes: {},
});

const customer = defineEntity('Customer', 'Customers', {
  attributes: attributes(
    nameOf({ required: true }),
    attribute('City', 'string'),
    attribute('Notes', 'multilinetext'),
  ),
  views: { All: { columns: { Name: {}, City: {} } } },
  forms: {
    Main: {
      type: 'Main',
      name: 'Main',
      layout: { tabs: { GENERAL: tab('General', 'LEFT', 'RIGHT'), ORDERS: tab('Orders', 'LEFT') } },
      columns: {
        Name: place('GENERAL'),
        City: place('GENERAL'),
        Notes: { ...place('GENERAL', 'RIGHT'), rows: 4 },
      },
    },
    Quick: {
      type: 'Modal',
      name: 'Quick',
      layout: { tabs: { GENERAL: tab('General', 'LEFT') } },
      columns: { Name: place('GENERAL'), City: place('GENERAL') },
    },
  },
});

const status = {
  type: 'choice',
  name: 'Order Status',
  options: {
    Open: { value: 0, locale: { 1030: { displayName: 'Åben' } } },
    Ready: { value: 1, locale: { 1030: { displayName: 'Klar' } } },
    Closed: 2,
  },
};

const order = defineEntity('Order', 'Orders', {
  attributes: attributes(
    lookup('Customer', 'Customer', {
      required: true,
      forms: {
        Main: { type: 'Main', name: 'Main', ...place('ORDERS') },
        Quick: { type: 'Modal' },
      },
    }),
    attribute('Status', status),
    attribute('Due', 'date'),
    attribute('Received', 'datetime'),
    attribute('Price', 'decimal'),
    attribute('Parts', 'integer'),
    attribute('Paid', 'boolean'),
  ),
  views: {
    All: { columns: { Name: {}, Customer: {}, Status: {}, Received: {}, Price: {}, Paid: {} } },
    ByName: { columns: { Name: { sorted: true, isSorted: true }, Status: {} } },
  },
  forms: {
    Main: {
      type: 'Main',
      name: 'Main',
      layout: { tabs: { GENERAL: tab('General', 'LEFT', 'RIGHT'), MONEY: tab('Money', 'LEFT') } },
      columns: {
        Name: place('GENERAL'),
        Customer: place('GENERAL'),
        Status: place('GENERAL'),
        Received: place('GENERAL', 'RIGHT'),
        Paid: place('GENERAL', 'RIGHT'),
        Price: place('MONEY'),
        Parts: place('MONEY'),
      },
    },
  },
});

/** A small workshop, as the build of its manifest leaves it. It uses only what both UIs do. */
export const manifest = {
  version: '1.0.0',
  apps: { Workshop: { title: 'Workshop' } },
  config: {},
  errorMessages: { 1030: { 'in-use': 'Bruges {0} steder' } },
  localization: {},
  entities: { Employee: employee, Customer: customer, Order: order },
} as unknown as ManifestDefinition;
