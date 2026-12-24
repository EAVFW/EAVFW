# Build your own UI

An app for tasks with nothing from a kit: a list, a record, a board and a menu. The hooks of
`@eavfw/core` read the manifest, fetch, check, save and know what the user may do. The components
here only draw, so change them as you like.

Copy the files, leave out the tests, and begin in `OwnUi.tsx`. It needs `@eavfw/core`,
`@eavfw/manifest`, `react` and `swr`, and a build that reads TypeScript in packages
(`transpilePackages` in Next).

```tsx
import manifestJson from './manifest.json';

<OwnUi manifestJson={manifestJson} base="/crm" />;
```

## Set up

| What            | Where                                                                                                                                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The manifest    | `readManifest(json)` gives a manifest from a JSON file or an answer the right type. See `manifest.ts`                                                                                                           |
| The user        | `readUser(answer)` turns the answer of `/.auth/me` into the user. Give `undefined` until it is known and `null` when nobody is signed in. See `OwnUi.tsx`                                                       |
| The addresses   | `makeBrowserNavigation(base)` in `browserNavigation.ts` uses the browser's own history. The server must answer every address below `base` with the same page. With a router, write the same functions around it |
| The language    | `locale="1033"` is English, `"1030"` Danish. It is for the words of core and for those of the manifest                                                                                                          |
| The app         | `appName` is a key in `apps` of the manifest                                                                                                                                                                    |
| Code of the app | `extensions`, by the names the manifest uses. Make the object outside a component. See `AddHourCommand.tsx`                                                                                                     |

`<EAVClientProvider baseUrl="/api">` says where the API is. An absolute address works too, when the
server lets the page call it with cookies. `onRequestInit` can change every request, e.g. add a header.

| Request                                        | For                                          |
| ---------------------------------------------- | -------------------------------------------- |
| `GET {baseUrl}/entities/Tasks?$top=…`          | A list: `{ "items": […], "count": 12 }`      |
| `GET {baseUrl}/entities/Tasks/records/{id}`    | A record: `{ "value": { … } }`               |
| `POST {baseUrl}/entities/Tasks/records`        | A new record. The answer has its `id`        |
| `PATCH {baseUrl}/entities/Tasks/records/{id}`  | The values that have changed, and only those |
| `DELETE {baseUrl}/entities/Tasks/records/{id}` | It is gone                                   |

`Tasks` is the `collectionSchemaName` of the entity. The hooks make these requests; do not make them
yourself.

## What to draw, and with what

| You want                              | Use                                                         | Example               |
| ------------------------------------- | ----------------------------------------------------------- | --------------------- |
| A list with search, order and pages   | `useRecordList`                                             | `TaskList.tsx`        |
| The same list after Back or a link    | `start` in `useRecordList`, and `setParam`                  | `listAddress.ts`      |
| The text of a cell                    | `formatValue`                                               | `TaskList.tsx`        |
| How many there are                    | `useRecordCount`                                            | `TaskApp.tsx`         |
| A board, or a value changed in a list | `useRecordChanges`                                          | `TaskBoard.tsx`       |
| A record, new or old                  | `useRecordForm`                                             | `TaskForm.tsx`        |
| To go on after a save                 | `useSaveAndGo`                                              | `TaskForm.tsx`        |
| A field with its label and errors     | `field.kind`, and `controlProps`                            | `TaskField.tsx`       |
| A lookup to search in                 | `useLookup` and `useLookupKeys`                             | `LookupField.tsx`     |
| A lookup at several kinds of record   | `usePolyLookup`                                             |                       |
| A field with several choices          | `useChoices`                                                |                       |
| To delete                             | `useDelete`                                                 | `DeleteQuestion.tsx`  |
| To ask about unsaved changes          | `useUnsavedChanges`                                         | `UnsavedQuestion.tsx` |
| A toolbar                             | `useCommandScope`, with `<CommandScope>` around the content | `Toolbar.tsx`         |
| A command of your own                 | `useCommand` in a component in `extensions.commands`        | `AddHourCommand.tsx`  |
| A new record with something filled in | `createUrl('task', { status: '0' })`                        | `TaskApp.tsx`         |
| Messages                              | `useMessages`                                               | `TaskApp.tsx`         |
| "Are you sure?" from a command        | `useOpenQuestion`, which has what `useConfirm` asks         |                       |
| A menu from the manifest              | `buildNavigation`                                           |                       |
| A wizard                              | `useWizardSteps`. `useWizard` says which one is open        |                       |
| What a workflow asks for              | `useWorkflowCommand`                                        |                       |

### Good to know

- `form.tabs` is without what the rules of the manifest hide. Draw it as it is.
- `field.readOnly` and `field.required` already count the rules in. `save` checks everything, and
  sends only what has changed.
- `useRecordList` goes to the first page when the search, a filter or what is listed changes.
- Show `form.outcome`: it is `saved` or `failed` whatever saved the record, also a command that is
  written in the manifest alone. Without it the user is not told. `useSavedMessage` in
  `TaskForm.tsx` does it.
- `<CurrentRecordContext.Provider>` and `<CurrentListContext.Provider>` let the commands of the
  manifest and of the app find the record and the list. Without them they have nothing to work on.
- `useUnsavedChanges` is for a page that draws everything itself. Inside `AppFrame` or
  `PageServices` use `usePageContent`; only one of them can hold the user back.
- The options of a lookup need `onMouseDown={(event) => event.preventDefault()}`. Without it a press
  takes the focus from the field, and the list closes before the click.
- `useRecordChanges` does not use the checks of the form. The server has the last word.
- Roles hide what the user cannot use. They protect nothing; the server must.

### Helpers for the keyboard and screen readers

These from `@eavfw/core/kit` are made for kits, and have no look. They are fine here too:

| Name                                                          | What it is for                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------- |
| `controlProps`, `focusProps`                                  | The attributes of a control, and when a field is checked        |
| `useLookupKeys`                                               | Arrows, Enter and Escape in a lookup                            |
| `toDateInput`, `fromDateInput`                                | A date to and from `<input type="date">`                        |
| `followLink`, `isPlainClick`, `moveBetweenLinks`              | Links that still open a new tab with Ctrl, and arrows in a menu |
| `useTabStop`, `stepFocus`, `moveInToolbar`, `useFittingCount` | Arrow keys in tabs and toolbars, and what there is room for     |
| `findFirstField`                                              | Where the focus begins in a dialog                              |

`useTableRows` and `useTableHeader` take the whole description of a table that core gives a kit. Use
them when you make a kit.

## When the server says no

A field gets the error when the answer is not a 2xx, e.g. 409, and looks like this:

```json
{
  "errors": [
    {
      "Error": "The name is taken",
      "Code": "name-taken",
      "ErrorArgs": ["Painting"],
      "AttributeSchemaName": "Name",
      "EntityCollectionSchemaName": "Tasks"
    }
  ]
}
```

- `AttributeSchemaName` finds the field. Without it the error is in `form.errors.general`.
- `EntityCollectionSchemaName` can be left out. It is needed when the error is in a new record that
  was sent along with this one.
- `Code` finds the text in the manifest: `"errorMessages": { "1033": { "name-taken": "{0} is taken" } }`.
  `ErrorArgs` fills in `{0}` and `{1}`. Without a text there, `Error` is shown.
- For any other answer core has words of its own, in the language of the app: not signed in (401), no
  access (403), not found (404), not accepted, a server that failed, and one that did not answer. The
  answer itself is never shown.

`form.errors.fields` is by logical name. An error can be at a field the form does not show, so draw
those too, as `WhatIsWrong` in `TaskForm.tsx` does.

## Change the manifest

Change a copy before it goes to the provider, as `manifest.ts` does. The server does not see it, so
change only what is shown.

| To                       | Write                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Rename something         | `displayName` or `pluralName`, and the same in `locale["1033"]` when it is there, since that one wins        |
| Choose columns and order | `views.All.columns`: `{ "Name": {}, "Hours": { "sorted": "descending" } }`                                   |
| Hide a command           | `ribbon: { "delete": { "roles": { "allowed": ["Manager"] } } }`. Also for `new`, `save` and those of the app |
| Add a command            | `ribbon: { "finish": { "text": "Finish", "workflow": { … } } }`, or a name from `extensions.commands`        |
| Hide or lock a field     | `visible` and `readonly` on the field in `forms.Main.columns`                                                |

A ribbon is on a view or on a form. The keys of entities, attributes, views and forms are those of
the manifest; the hooks take the logical name, e.g. `task`.

## What it does not do

- When two people change the same record, the last save wins, field by field. Nobody is warned.
- The manifest does not always say how long a text may be. The server then says so on save.

## Between a kit and nothing

A page of your own can use a kit too: give `EavProvider` a `kit`, and `const { kit } = useEav()` has
`<kit.Button>` and `<kit.Table>`. Or keep the pages and replace one part:
`{ ...shadcnKit, Table: MyTable }`.
