# Parity

Scenarios that are written once and run in three UIs: `@eavfw/apps` as an app made from the template mounts it, and the new UI in the Fluent kit and the shadcn kit. All three get the same manifest and the same server in memory, in a real browser.

```sh
npx vitest run --project browser packages/parity
npx vitest run --project browser packages/parity/src/scenarios/lists.browser.test.tsx -t fluent
```

## A scenario

```tsx
describeParity([
  {
    name: 'a column sorts both ways',
    run: async (user) => {
      await user.open('order');
      await user.sort('Name', 'A to Z');
      await user.sees('rows', ['Brake pads', 'New chain', 'Oven door']);
      await user.reads('Orders', '$orderby=name asc&$top=100&$skip=0');
    },
  },
]);
```

A scenario says what a user does and finds, and nothing about buttons in the page's HTML.

|                                                                        |                                                                                                |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `open('order')`, `open('order/o1')`, `open('order/new?customerid=c1')` | goes to a place, in a page that is loaded anew                                                 |
| `command`, `sort`, `filter`, `fill`, `choose`, `answer`, ...           | a step, see `Steps` in `src/harness/Ui.ts`                                                     |
| `sees(part, expected)`                                                 | waits until a part of the screen is so, and checks that it stays so. The parts are in `Screen` |
| `sends(requests)`                                                      | the changes the server got since last time, with address and body                              |
| `reads(collection, query)`                                             | filter, order and page of the rows last asked for                                              |

What is expected is what `@eavfw/apps` does. Run the scenario there first and write down what you see. A change that was sent and not named fails the scenario at its end.

The app is the workshop in `src/app`: customers, orders and employees. A scenario that needs more gives its own `setup`, made from the workshop.

## A deliberate difference

Name it and say why in `src/harness/differences.ts`. Then say in the scenario what the new UI does instead:

```ts
await user.sees(
  'dialog',
  null,
  differs('deleteAsksFirst', { title: 'Slet 1 post?', buttons: ['Slet', 'Annuller'] }),
);
await user.inNewUi('deleteAsksFirst', () => user.answer('Slet'));
```

The scenario fails when the two differ in another way, and when they no longer differ.

## Something not built yet

Write the scenario, see it pass in `@eavfw/apps`, and add `waiting: BOTH_KITS`. It must then fail in the kits. The day it passes, the test says so: take the kit off the list.

## A new step or part

Add it to `src/harness/Ui.ts` and to both drivers, `src/oldUi` and `src/newUi`. Only the drivers know the HTML.
