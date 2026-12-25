import { changeEntity, withView } from '../app/changeEntity';
import { attribute, attributes } from '../app/defineEntity';
import { makeTables } from '../app/tables';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const IDAS = "Ida's chain";
const RING = 'Chain & ring #1';
const OTHERS = ['Brake pads', 'Oven door'];

const withName = (name: string) => {
  const tables = makeTables();
  tables.Orders[0].name = name;
  return { tables, manifest: changeEntity('Order', withView({ columns: { Name: {} } })) };
};

describeParity([
  {
    name: 'a list has the names of the records it points at',
    setup: { manifest: changeEntity('Order', withView({ columns: { Name: {}, Customer: {} } })) },
    run: async (user) => {
      await user.open('order');
      await user.sees('rows', [
        'New chain | Birch Bikes',
        'Brake pads | Birch Bikes',
        'Oven door | Alder Inn',
      ]);
    },
  },
  {
    name: 'an apostrophe in a filter',
    setup: withName(IDAS),
    run: async (user) => {
      await user.open('order');
      await user.filter('Name', 'Contains', "Ida's");
      await user.reads(
        'Orders',
        "$filter=contains(name,'Ida's')&$top=100&$skip=0",
        differs('anythingCanBeSearched', "$filter=contains(name,'Ida''s')&$top=100&$skip=0"),
      );
      await user.sees('rows', [IDAS, ...OTHERS], differs('anythingCanBeSearched', [IDAS]));
    },
  },
  {
    name: 'signs in a filter that mean something in an address',
    setup: withName(RING),
    run: async (user) => {
      await user.open('order');
      await user.filter('Name', 'Contains', '& ring #1');
      await user.sees('rows', [RING, ...OTHERS], differs('anythingCanBeSearched', [RING]));
    },
  },
  {
    name: 'a column with a file',
    setup: {
      manifest: changeEntity('Order', (order) =>
        withView({ columns: { Name: {}, Drawing: {} } })({
          ...order,
          attributes: { ...order.attributes, ...attributes(attribute('Drawing', 'binary')) },
        } as typeof order),
      ),
      tables: { ...makeTables(), Orders: [{ id: 'o1', name: 'Bell', drawing: btoa('a bell') }] },
    },
    run: async (user) => {
      await user.open('order');
      await user.sees('columns', ['Name', 'Drawing'], differs('filesAreNotListed', ['Name']));
      await user.sees('rows', ['Bell | YSBiZWxs'], differs('filesAreNotListed', ['Bell']));
      const said = 'Siden bruger noget, der ikke er understøttet endnu';
      await user.shows(said, false, differs('filesAreNotListed', true));
    },
  },
]);
