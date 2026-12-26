# From @eavfw/apps to the new UI

How an existing app gets the UI drawn by `@eavfw/core` and a kit. The manifest and the server stay as
they are. Both UIs can live in one app, so move one step at a time and stop wherever you like.

| Today                                        | After                                                |
| -------------------------------------------- | ---------------------------------------------------- |
| `@eavfw/apps`, `@eavfw/forms`                | `@eavfw/core` with `@eavfw/ui-fluent` or `ui-shadcn` |
| `RegisterControl`, `RegisterFeature`, ...    | One `Extensions` object given to `EavProvider`       |
| A page for lists, one for forms, one for ... | One page that gives its address to `EavPage`         |
| Themes registered as features                | The theme of the kit's root                          |

## 1. Put the new UI on an address of its own

Follow `examples/ui-kits`. It adds `/preview/fluent/...` beside the pages you have, with the same
manifest, sign-in and data. Use this to begin with:

- `fluentKit` in `FluentRoot`, with the app's themes for Fluent v9. An app made from the template
  registers them as `defaultV2Theme` and `topBarV2Theme`. The app looks the way it does now.
- `classicPreset`, which has the habits users know: 100 rows, a double click opens.
- `EAVApp` and `UserProvider` around it, as today. The first has the address of the API. The second has
  who is signed in, which `Preview.tsx` hands on to `EavProvider`.

First raise all packages from `@eavfw` that the app has, in one step. `@eavfw/core`, the kits and the
adapter need `@eavfw/manifest` 1.5, and the adapter also `@eavfw/apps` 1.4 and `@eavfw/forms` 1.2. An app
that keeps an older one gets two copies of it, and the build can stop where their types meet. `@latest`
matters: without it npm keeps a version the app has pinned.

```bash
npm install @eavfw/apps@latest @eavfw/next@latest @eavfw/forms@latest @eavfw/expressions@latest \
  @eavfw/hooks@latest @eavfw/manifest@latest @eavfw/utils@latest
```

If npm answers `ERESOLVE`, two packages from others disagree about a third. `--force` goes on anyway.
Then add the new ones:

```bash
npm install @eavfw/core @eavfw/manifest swr @eavfw/ui-fluent @eavfw/apps-adapter \
  @fluentui/react-components @fluentui/react-datepicker-compat
```

These versions are on npm from the release that has `@eavfw/core` 1.0.0. To try them before that, use a
checkout as the example's README describes.

The packages are TypeScript, so Next has to compile them. How depends on `next.config.js`:

- It reads `NEXT_TRANSPILE_MODULES`: add the packages there, in `.env`.
- It has a fixed `transpilePackages` list: add them to the list, with `@eavfw/apps-adapter` from step 2:

```js
transpilePackages: [
  // what is there already
  '@eavfw/core',
  '@eavfw/ui-fluent',
  '@eavfw/apps-adapter',
],
```

## 2. Bring along what the app has registered

```tsx
import '../components/registerAll'; // where the app calls RegisterControl and the others
import { adaptRegistrations } from '@eavfw/apps-adapter';

export const extensions = adaptRegistrations();
```

Give it to `<EavProvider extensions={extensions}>`. Controls, views and commands written for
`@eavfw/apps` now run in the new pages. See the adapter's README for what the old hooks answer.

Controls drawn with Fluent v8 (`@fluentui/react`) got their theme and icons from the old layout. Keep
both for as long as one of them is left. `Preview` is the component from step 1, and `defaultTheme` the
theme the app registers by that name:

```tsx
import { initializeIcons, ThemeProvider } from '@fluentui/react';

initializeIcons(); // once, where the app starts

<ThemeProvider theme={defaultTheme}>
  <Preview />
</ThemeProvider>;
```

These are not brought along. Write them again, most are a few lines:

| Registered today                                    | In `Extensions`                                                                                                                         |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| A function named in `scripts.preSave` of a form     | `checks`: `(values, entityName) => string \| null`, may be async. A text stops the save and is shown                                    |
| A function named in `scripts.onInit` of a form      | `scripts`: `(record) => void`. It runs once; change the record with `record.setValue`                                                   |
| `RegisterFeature('useEvaluateFormDefinition', ...)` | Often nothing, as the core works out the expressions in the manifest. `functions` adds one of your own, and `refineForm` changes a form |
| `RegisterFeature('WizardExpressionsProvider', ...)` | Often nothing, as the core works out the expressions on the steps of a wizard too. `functions` adds one of your own                     |
| `RegisterFeature('FormLayout', ...)` and the others | `layouts`, by the same names. Give `<EavPage layout="...">` the one to use. `AppFrame` is the core's own frame                          |
| `defaultV2Theme` and `topBarV2Theme`                | The props of `FluentRoot`, or the variables in the styles of `ui-shadcn`                                                                |

## 3. See what is missing

`findGaps` reads the whole manifest and lists what nobody draws. Make it a test in the app:

```ts
import { findGaps, knownNames } from '@eavfw/core';
import { fluentKit } from '@eavfw/ui-fluent';

it('knows everything the manifest uses', () => {
  expect(findGaps(manifest, knownNames(extensions, fluentKit))).toEqual([]);
});
```

| `kind`                         | What to do                                                                                           |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `control`, `view`, `command`   | Add the name to `controls`, `cells`, `panels`, `views` or `commands`, or take it out of the manifest |
| `dashboard`                    | Add a panel with the name of the dashboard or of its `control`                                       |
| `expression`                   | Add the function to `functions`                                                                      |
| `fieldPlacement`               | The entity has no such attribute, or the form no such tab, column or section                         |
| `viewColumn`                   | The entity has no such attribute, or it does not fit in a cell, like a file or several choices       |
| `icon`                         | The kit has no picture with that name. Add one to `icons`, or the old one with `adaptIcon`           |
| `attributeType` and the others | The core has nothing for it. Use a control of your own, or accept it                                 |

The list is seldom empty the first time. Write down the gaps you accept, each with its reason, and the
test tells you about new ones:

```ts
const ACCEPTED = [
  // Nobody has used the button since the letters moved to the server.
  'command Order/forms/Main/ribbon/PrintLetter: PrintLetter',
];

it('knows everything the manifest uses', () => {
  const gaps = findGaps(manifest, knownNames(extensions, fluentKit)).map(
    ({ kind, entityName, path, detail }) => `${kind} ${[entityName, ...path].join('/')}: ${detail}`,
  );
  expect(gaps.sort()).toEqual(ACCEPTED);
});
```

A name on a field, on a column and on a tab are three things: `controls`, `cells` and `panels`.
`adaptRegistrations` cannot tell which of them an old control was written for, so it adds it to all
three. `findGaps` then says nothing about it, also where it does not fit. Open each place the manifest
uses an old control once and see that it works.

A page also says so itself when it uses something that is missing. What the code of the app asks for, in
place of the manifest, `findGaps` cannot see: an unknown icon is a warning in the console while you
develop.

## 4. Look at what is different on purpose

`packages/parity/src/harness/differences.ts` lists every place where the new UI is meant to do
something else than `@eavfw/apps`, and why. Tell the users about these before the switch:

- Delete asks first, and unsaved changes can be answered with staying.
- Empty required fields and texts that are too long are pointed out before anything is sent.
- A save sends only the changed values. A change that is undone leaves nothing to save.
- Escape asks before it closes a dialog or a wizard with something filled in.
- A name typed in a lookup and not chosen leaves the lookup as it was.
- `save: { visible: false }` in the ribbon of a form takes Save away, as it does for New and Delete.
- The address of a view with `roles` shows the first view to those who have none of them.
- A list leaves out a column of files, and says so.
- Commands with roles are hidden from those who do not have them. New and Delete come first.
- In a dialog the button that does the work comes before the one that leaves.

The server decides what a user may do, as before. Hiding a command is a help, not a lock.

## 5. Switch

Put the new page at the root (`makeNextNavigation(Router, '')`), and keep the old pages at an address
of their own until nobody asks for them. Links in mails point at the old addresses, so redirect them.

Pages of the app's own go in `EavPage` as children, and get the frame around them:

```tsx
<EavPage>
  <Report />
</EavPage>
```

## 6. Replace old code one name at a time

```tsx
export const extensions = mergeExtensions(adaptRegistrations(), {
  controls: { Rating }, // wins over the old one
  commands: { approve: ApproveCommand },
});
```

A control gets its value, `onChange`, label and errors as props, so spread them on a kit part when
one fits: `<kit.TextField {...props} value={String(props.value ?? '')} />`. `packages/core/README.md`
shows how a command is written, ADR-0012 lists the other kinds, and the README of the adapter has a
table from old hooks to new. When nothing old is left, remove the `ThemeProvider` and
`initializeIcons` of Fluent v8, `@eavfw/apps-adapter`, then `@eavfw/apps` and `@eavfw/forms`. Two
things in `@eavfw/apps` need something in their place first: `EAVApp`, where `EAVClientProvider`
from `@eavfw/manifest` takes the address of the API, and `UserProvider`, as `EavProvider` only takes
the user and does not ask the server who it is.

## 7. Another look, if you want one

Change `fluentKit` and `FluentRoot` to `shadcnKit` and `KitRoot`, and the preset to `modernPreset`.
Code of your own that draws with `useEav().kit` follows along. What still imports Fluent does not.
To draw everything yourself, see `examples/own-ui`.
