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
server lets the page call it with cookies; `OwnUi.tsx` then has to ask for `/.auth/me` there too.
`onRequestInit` can change every request of the hooks, e.g. add a header.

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
| A link that starts the page afresh    | A `key` that is another one for every visit                 | `TaskApp.tsx`         |
| A filter                              | `setFilter`, by the key of a column in the view             | `TaskList.tsx`        |
| A filter by a lookup                  | `setFilter` with `isId: true`, see below                    |                       |
| The text of a cell                    | `formatValue`                                               | `TaskList.tsx`        |
| How many there are                    | `useRecordCount`                                            | `TaskApp.tsx`         |
| A board, or a value changed in a list | `useRecordChanges`                                          | `TaskBoard.tsx`       |
| A record, new or old                  | `useRecordForm`                                             | `TaskForm.tsx`        |
| To go on after a save                 | `useSaveAndGo`                                              | `TaskForm.tsx`        |
| A field with its label and errors     | `field.kind`, and `controlProps`                            | `TaskField.tsx`       |
| A lookup to search in                 | `useLookup`, `useLookupFilter` and `useLookupKeys`          | `LookupField.tsx`     |
| A lookup at several kinds of record   | `usePolyLookup`                                             |                       |
| A field with several choices          | `useChoices`                                                |                       |
| To delete                             | `useDelete`                                                 | `DeleteQuestion.tsx`  |
| To ask about unsaved changes          | `useUnsavedChanges`                                         | `UnsavedQuestion.tsx` |
| A toolbar                             | `useCommandScope`, with `<CommandScope>` around the content | `Toolbar.tsx`         |
| A command of your own                 | `useCommand` in a component in `extensions.commands`        | `AddHourCommand.tsx`  |
| A new record with something filled in | `createUrl('task', { status: '0' })`                        | `TaskApp.tsx`         |
| A question that must be answered      | `<dialog>` with `showModal`                                 | `Question.tsx`        |
| Messages                              | `useMessages`                                               | `TaskApp.tsx`         |
| "Are you sure?" from a command        | `useOpenQuestion`, which has what `useConfirm` asks         |                       |
| A menu from the manifest              | `buildNavigation`                                           |                       |
| A wizard                              | `useWizardSteps`. `useWizard` says which one is open        |                       |
| What a workflow asks for              | `useWorkflowCommand`                                        |                       |

### Good to know

- `form.tabs` is without what the rules of the manifest hide. Draw it as it is.
- `field.readOnly` and `field.required` already count the rules in. `save` checks everything, and
  sends only what has changed.
- `setFilter('Project Id', { operator: 'equals', value: id, isId: true })` finds the tasks of a
  project. Without `isId` the value is compared with the name of the project, and an id gives an empty
  list. With it, a value that is not a whole id filters nothing. For what is not a column of the view, give `useRecordList` a `filter`, e.g.
  `projectid eq ${id}`.
- In such a `filter` a choice is compared with `eq` or `ne` and its number: `status eq 0 or status eq 1`.
  The server does not answer `lt`, `gt` or `in` for a choice, nor an id between quotes.
- `useLookupFilter` gives the filter the manifest has on a lookup, with the values of the form in it.
  Without it `useLookup` offers every record.
- Every button that does not save has `type="button"`. Without it Enter in a field of a `<form>` presses
  the first of them.
- `useRecordList` goes to the first page when the search, a filter or what is listed changes.
- Show `form.outcome`: it is `saved` or `failed` whatever saved the record, also a command that is
  written in the manifest alone. Without it the user is not told. `useSavedMessage` in
  `TaskForm.tsx` does it.
- `useMessages` takes a message with a `timeout` away by itself. The others stay until `close`.
- When a save has failed, move the focus to the first field that is wrong, as `useFocusOnError` in
  `TaskForm.tsx` does.
- `<CurrentRecordContext.Provider>` and `<CurrentListContext.Provider>` let the commands of the
  manifest and of the app find the record and the list. Without them they have nothing to work on.
- `useUnsavedChanges` is for a page that draws everything itself. Inside `AppFrame` or
  `PageServices` use `usePageContent`; only one of them can hold the user back.
- `useRecordChanges` does not use the checks of the form. The server has the last word.
- Roles hide what the user cannot use. They protect nothing; the server must.

### A choice that is stored as text

A `choice` in the manifest is stored as a number. When the attribute is a text with a few allowed
values, name a control on the field in the form, `"Stage": { …, "control": "Stage" }`, and draw it in
`PlainControl` of `TaskField.tsx`, before the `switch`:

```tsx
if (field.control === 'Stage') {
  return (
    <select {...props} value={text} onChange={(event) => change(event.target.value || null)}>
      <option value="" />
      {['Lead', 'Offer', 'Won'].map((stage) => (
        <option key={stage}>{stage}</option>
      ))}
    </select>
  );
}
```

A filter by it is `{ operator: 'equals', value: 'Won' }`.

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

The user can only be told why when the server answers in this form, with a status that is not a 2xx,
e.g. 409. A name that is too long or a project that still has tasks needs it too: an answer of another
form, such as a 500 with a stack trace, only gives a general sentence.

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

| To                       | Write                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Rename something         | `displayName` or `pluralName`, and the same in `locale["1033"]` when it is there, since that one wins           |
| Choose columns and order | `views.All.columns`: `{ "Name": {}, "Hours": { "sorted": "descending" } }`                                      |
| Hide a command           | `ribbon: { "delete": { "roles": { "allowed": ["Manager"] } } }`. Also for `new`, `save` and those of the app    |
| Add a command            | `ribbon: { "finish": { "text": "Finish", "workflow": { … } } }`, or a name from `extensions.commands`           |
| Hide or lock a field     | `visible` and `readonly` on the field in `forms.Main.columns`                                                   |
| Choose fields for one    | `views` and `forms`, also when it has none and shows everything: `simpleView` and `simpleForm` in `manifest.ts` |

A ribbon is on a view or on a form. The keys of entities, attributes, views and forms are those of
the manifest; the hooks take the logical name, e.g. `task`.

### Expressions

`visible`, `readonly` and `required` on a field, `visible` on a command, and many texts can
be an expression: `"@equals(formvalue('status'), 1)"`, or `"Hello @{formvalue('name')}"` in a text.
`formvalue` takes the logical name. These functions are there:

| For        | Functions                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yes and no | `if`, `and`, `or`, `not`, `equal`, `equals`, `greater`, `greaterOrEquals`, `less`, `lessOrEquals`, `bool`                                                     |
| The record | `formvalue`, `record`, `year`                                                                                                                                 |
| Texts      | `concat`, `toLower`, `toUpper`, `trim`, `string`, `startsWith`, `endsWith`, `indexOf`, `lastIndexOf`, `replace`, `split`, `substring`, `formatNumber`, `guid` |
| Numbers    | `add`, `sub`, `mul`, `div`, `mod`, `min`, `max`, `int`, `float`, `rand`                                                                                       |
| Lists      | `length`, `empty`, `contains`, `first`, `last`, `skip`, `take`, `join`, `union`, `intersection`, `array`, `createArray`, `range`                              |
| Encoding   | `base64`, `base64ToString`, `base64ToBinary`, `binary`, `dataUri`, `dataUriToBinary`                                                                          |

`extensions.functions` adds one of your own.

## What it does not do

- When two people change the same record, the last save wins, field by field. Nobody is warned.
- The manifest does not always say how long a text may be. The server then says so on save.

## Between a kit and nothing

A page of your own can use a kit too: give `EavProvider` a `kit`, and `const { kit } = useEav()` has
`<kit.Button>` and `<kit.Table>`. Or keep the pages and replace one part:
`{ ...shadcnKit, Table: MyTable }`.
