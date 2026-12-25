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
| `press('Double 1')`                                                    | a button the app has drawn                                                                     |
| `openStep('Who')`                                                      | a step of the open wizard                                                                      |
| `sees(part, expected)`                                                 | waits until a part of the screen is so, and checks that it stays so. The parts are in `Screen` |
| `seesText(text)`, `seesNoText(text)`                                   | anywhere on the screen                                                                         |
| `shows(text, expected, difference)`                                    | whether a text is there, when that is where the two differ                                     |
| `workflowEnds()`                                                       | waits until the page knows how the last workflow went                                          |
| `sends(requests)`                                                      | the changes the server got since last time, with address and body                              |
| `reads(collection, query)`                                             | filter, order and page of the rows last asked for                                              |

What is expected is what `@eavfw/apps` does. Run the scenario there first and write down what you see. A change that was sent and not named fails the scenario at its end.

The app is the workshop in `src/app`: customers, orders and employees. A scenario that needs more gives its own `setup`, made from the workshop.

`width` in a scenario is that of the window, for a list on a phone.

## Workflows

`setup.workflows` has the workflows of the app by name. `run` gets what was sent and may change the tables; `metadata` is what it asks for first. See `scenarios/commands.browser.test.tsx`.

`@eavfw/apps` asks for the answer after a second, and in some places after five.

## Code of the app

What an app adds is in `src/extensions`, once for each way to add it. `inOldUi` registers it in `@eavfw/apps`, and `extensions` is the same for the new UI. Spread both into `setup`:

```ts
setup: { ...doubleControl, manifest: changeEntity('Order', withFields([...])) }
```

Registrations in `@eavfw/apps` last until the page is closed, which is as long as a test file runs. So a name is registered in one way only.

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

It can fail for another reason than the one you mean. Read the reason once, before you build: take `waiting` off and run it with `-t fluent`.

On a busy machine such a scenario can fail because it waits only briefly. The test is then green although the feature is there, so take the kit off yourself when you have built it.

This is how `src/newUi` finds what a kit has not drawn before. Draw it so, or change the driver along with the kit:

| Part or step                  | Found by                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `steps`, `openStep`           | a `button` in an `ol`. The current one has `aria-current="step"`, one that cannot be opened is disabled      |
| `answer('Next')` in a wizard  | a button in the open dialog, with the words of `wizardWords.ts`. The server still gets `Next` as the trigger |
| `cards`                       | each `li` in `main`, with all its text. A list with cards has no `tbody`                                     |
| `pressOn(card, name)`         | a button with that name inside the `li`                                                                      |
| `chooseForm`                  | a list of choices labelled `Formular`                                                                        |
| `chooseOfKind('About', kind)` | a list of choices labelled `About: type`, beside the one labelled `About`                                    |
| `press('Info')`               | a button named `Info` at the field                                                                           |
| `canCreate`                   | a button named `New` below the choices of a lookup                                                           |
| `fieldLines`                  | controls whose middles are at the same height, give or take 10 pixels                                        |
| `narrowFields`                | controls less than 80 % as wide as the widest                                                                |
| `focused`                     | the name of `document.activeElement`                                                                         |

## A new step or part

Add it to `src/harness/Ui.ts` and to both drivers, `src/oldUi` and `src/newUi`. Only the drivers know the HTML.
