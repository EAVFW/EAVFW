import { describeParity } from '../harness/describeParity';
import { place } from '../app/defineEntity';
import { changeEntities, changeEntity } from '../app/changeEntity';

const forManagers = { roles: { allowed: ['Manager'] } };
const withRoles = changeEntity('Order', (order) => ({
  ...order,
  views: {
    ...order.views,
    All: { columns: { Name: {}, Price: forManagers, Status: {} } },
    ByName: { ...order.views?.ByName, ...forManagers },
  },
  forms: {
    Main: {
      ...order.forms?.Main,
      columns: { Name: place('GENERAL'), Status: { ...place('GENERAL'), ...forManagers } },
    },
  },
}));

const placeFor = (role: string) => ({
  sitemap: { app: 'Workshop', area: 'Shop', group: 'Work', roles: { allowed: [role] } },
});
const placesWithRoles = changeEntities({
  Customer: (customer) => ({ ...customer, ...placeFor('Manager') }),
  Order: (order) => ({ ...order, ...placeFor('Clerk') }),
});

describeParity([
  {
    name: 'the navigation shows the lists of an area',
    run: async (user) => {
      await user.open('order');
      await user.sees('navigation', ['Work', 'Customers', '> Orders']);
      await user.follow('Customers');
      await user.sees('place', 'customer');
      await user.sees('navigation', ['Work', '> Customers', 'Orders']);
      await user.sees('rows', ['Birch Bikes | Aarhus', 'Alder Inn | Odense', 'Cedar School | ']);
      await user.back();
      await user.sees('place', 'order');
    },
  },
  {
    name: 'another area has other lists',
    run: async (user) => {
      await user.open('order');
      await user.chooseArea('Office');
      await user.sees('navigation', ['People', 'Employees']);
      await user.follow('Employees');
      await user.sees('place', 'employee');
    },
  },
  {
    name: 'without the role, columns, fields and views are left out',
    setup: { manifest: withRoles },
    run: async (user) => {
      await user.open('order');
      await user.sees('columns', ['Name', 'Status']);
      await user.sees('view', null);
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain' });
    },
  },
  {
    name: 'with the role, they are there',
    setup: { manifest: withRoles, roles: ['Clerk', 'Manager'] },
    run: async (user) => {
      await user.open('order');
      await user.sees('columns', ['Name', 'Price', 'Status']);
      await user.sees('view', 'All');
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Status: 'Åben' });
    },
  },
  {
    name: 'a list for some roles is not in the navigation of others',
    setup: { manifest: placesWithRoles, roles: ['Clerk'] },
    run: async (user) => {
      await user.open('order');
      await user.sees('navigation', ['Work', '> Orders']);
    },
  },
]);
