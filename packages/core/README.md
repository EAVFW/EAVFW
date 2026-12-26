# @eavfw/core

The manifest-driven part of EAVFW without any appearance. Choose a look by passing a UI kit:

```tsx
import { classicPreset, EavPage, EavProvider } from '@eavfw/core';
import { KitRoot, shadcnKit } from '@eavfw/ui-shadcn';

<KitRoot>
  <EavProvider
    manifest={manifest}
    kit={shadcnKit}
    preset={classicPreset}
    navigation={navigation}
    appName="DefaultApp"
    user={user}
    locale="1030"
  >
    <EavPage entityName="permission" />
  </EavProvider>
</KitRoot>;
```

Swap in `fluentKit` from `@eavfw/ui-fluent` (inside `FluentRoot`) and nothing else changes.
The logo is `/logo.png` unless `logo` names another; `null` is for none.

`EavPage` is the frame with a list in it, or a record when it gets a `recordId`. Mount it and the
provider once and give them the address. A page of your own goes in `AppFrame` and hands its
commands and header to the frame with `usePageContent`.

## Add your own code

Everything an app adds goes in one object, by the name the manifest uses:

```tsx
import { lazy } from 'react';
import { useCommand, useCurrentRecord, useMessages } from '@eavfw/core';
import type { Extensions } from '@eavfw/core';

function ApproveCommand() {
  const record = useCurrentRecord();
  const { show } = useMessages();
  const approve = async () => {
    record?.setValue('status', 1);
    const result = await record?.save();
    if (result?.ok) show({ key: 'approved', intent: 'success', title: 'Approved' });
  };
  useCommand({ key: 'approve', label: 'Approve', onRun: approve });
  return null;
}

const extensions: Extensions = {
  commands: { approve: ApproveCommand }, // "ribbon": { "approve": {} }
  controls: { Drawing: lazy(() => import('./Drawing')) }, // "control": "Drawing"
  functions: { isWeekend: () => [0, 6].includes(new Date().getDay()) }, // "@isWeekend()"
};

<EavProvider extensions={extensions} {...others} />;
```

A name the manifest uses and nobody has added is shown on the page, and `findGaps` lists them all.

Some commands need no code, because the manifest says what they do:

```json
"ribbon": {
  "accept": {
    "text": "Accept",
    "roles": { "allowed": ["Manager"] },
    "workflow": {
      "actions": {
        "fill": { "type": "UpdateRecord", "inputs": { "data": { "status": 2 } } },
        "store": { "type": "SaveForm", "runAfter": { "fill": ["Succeeded"] } }
      }
    }
  },
  "receipt": { "text": "Send receipt", "workflow": "SendReceipt" }
}
```

A named workflow gets the selected rows or the record, asks for what it needs first, and the page is
shown anew when it is done. `<WorkflowCommand>` is the same command from code, and `useWorkflow` starts
one without a word.

| In a command                | Use                                                                     |
| --------------------------- | ----------------------------------------------------------------------- |
| The form around it          | `useCurrentRecord`: `values`, `getValues`, `setValue`, `save`, `reload` |
| The list and what is chosen | `useCurrentList`: `selectedRecords`, `reload`                           |
| Tell or ask the user        | `useMessages`, `useConfirm`, or `<ActionDialog>` around your own        |
| Work that takes time        | `useTask`, which keeps the progress bar on                              |
| Needs the record saved      | `const saved = await record.save()`, then go on with `saved.id`         |

`useCommand` works in anything on a page: a tab, a field, or a view that draws `<RecordTable>` itself.
ADR-0012 has the other kinds. Controls and commands registered with `@eavfw/apps` work through
`adaptRegistrations` from `@eavfw/apps-adapter`.

## Draw a page yourself

Leave `kit` out and use the hooks. They have the roles, the rules, the checks and the saving:

```tsx
function MyTasks() {
  const { records } = useRecordList({ entityName: 'task' });
  const { recordUrl } = useNavigation();
  return (
    <>
      {records.map(({ id, name }) => (
        <a key={id} href={recordUrl('task', id)}>
          {name}
        </a>
      ))}
    </>
  );
}
```

`examples/own-ui` is a whole app made this way: a list, a record, a board, and what happens between
them. Its README says which function and which file belong to each task. Copy it and begin there.

## All you can import

Everything `@eavfw/core` has besides types. Each has a comment with more, most with an example, and
its props and options have types of the same name, e.g. `RecordListOptions`.

**Set up the UI**

| Name                              | What it is for                                                       |
| --------------------------------- | -------------------------------------------------------------------- |
| `EavProvider`                     | Around everything: manifest, kit, preset, navigation, user           |
| `classicPreset`, `modernPreset`   | Habits: rows on a page, what a click opens                           |
| `useEav`                          | What the provider got: `kit`, `model`, `texts`, `user`, `navigation` |
| `readManifest`                    | A manifest imported from JSON, with the type the provider wants      |
| `readUser`                        | The user for the provider, from the answer of `/.auth/me`            |
| `getSignOutHref`, `toSignOutHref` | The address that signs the user out, and comes back here or there    |
| `mergeExtensions`                 | Several `Extensions` as one. The last to add a name wins             |
| `findGaps`, `knownNames`          | What the manifest uses and nobody draws, see `docs/migrating.md`     |

**Pages and parts of them, drawn by the kit**

| Name                        | What it is for                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `EavPage`                   | The page for an address: a list, a record, an area or a dashboard, with its layout |
| `AppFrame`                  | Top bar, navigation and commands around a page of your own                         |
| `PageServices`              | Messages, dialogs and the guard of changes, for a layout without `AppFrame`        |
| `AppPicker`                 | The apps of the manifest to choose between                                         |
| `AreaPage`, `DashboardPage` | The first page of an area, and one dashboard                                       |
| `RecordList`, `RecordForm`  | The page of a list, and of one record                                              |
| `RecordTable`               | The rows of a list from `useRecordList`, with sorting, filters and pages           |
| `RelatedList`               | The records that point at this one                                                 |
| `RecordField`               | One field of a form from `useRecordForm`                                           |
| `RecordDialog`              | Fill in a new record without saving it                                             |
| `ActionDialog`              | A dialog that does something, around content of your own                           |
| `HtmlBlock`                 | HTML from the server, cleaned first                                                |
| `WorkflowCommand`           | A command that asks and starts a workflow                                          |
| `ManifestCommand`           | A command the manifest describes, drawn as if the app had no code for it           |

**In your own commands, controls and panels**

| Name                                 | What it is for                                                     |
| ------------------------------------ | ------------------------------------------------------------------ |
| `useCommand`                         | Puts a button in the command bar while the component is there      |
| `useCurrentRecord`, `useCurrentList` | The form and the list around the component, or null                |
| `useAddedRecords`                    | New records of another entity, saved together with this one        |
| `useReload`                          | Fetches everything on the page again                               |
| `useMessages`, `useConfirm`          | Tell the user something, and ask before going on                   |
| `useTask`                            | Runs work with the progress bar on                                 |
| `useWorkflow`                        | Starts a workflow without a dialog                                 |
| `useWizard`, `useWizardForNew`       | Opens a wizard, by name or the one that stands in for a new record |
| `useNavigation`                      | Addresses, and going to them. Asks before changes are lost         |
| `useAppInfo`, `useApps`              | Which app, area and page is shown, and the apps the user may open  |
| `usePageContent`                     | Gives the frame the commands and header of a page of your own      |

**Draw a page yourself**

| Name                                      | What it is for                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------ |
| `useRecordList`                           | Rows and columns, and search, sorting, filters, pages and selection                  |
| `useRecordCount`                          | How many records there are, without fetching them                                    |
| `useRecordChanges`                        | Changes a value of a record in a list or on a board, and takes it back when it fails |
| `useDelete`                               | Deletes records: the question, what failed, and the lists afterwards                 |
| `getOperators`, `needsValue`              | The filters that fit a column, and which of them need a value                        |
| `formatValue`                             | A value as text, as a list shows it                                                  |
| `getTextLink`                             | The address behind an email, a phone number or a link                                |
| `useRecordForm`                           | Tabs, values, errors, and `save` with the checks and rules                           |
| `useSaveAndGo`                            | Saves, and then goes back, to the record or to a new one                             |
| `useUnsavedChanges`                       | Asks before changes are lost: stay, leave, or save and go on                         |
| `useFormScripts`                          | Runs `scripts.onInit` of the form around it                                          |
| `useLookup`, `usePolyLookup`              | Search what a lookup can point at, of one kind or several                            |
| `useLookupFilter`                         | The filter the manifest has on a lookup, with the values of the form in it           |
| `useChoices`                              | The values of a field with several choices                                           |
| `useDescription`                          | The help of a field, from the manifest or the app's own records                      |
| `parseNumber`, `toNumberText`             | A number to and from what is typed, in the language of the app                       |
| `useCommandScope`, `CommandScope`         | All commands of a page, in order, and around the content they are for                |
| `useWorkflowCommand`                      | What a workflow asks for, starting it, and how it went                               |
| `useWizardSteps`                          | The steps of a wizard, and going between them                                        |
| `useOpenQuestion`                         | What `useConfirm` is asking, for a page without `AppFrame`                           |
| `buildNavigation`                         | The areas, groups and lists the user may see                                         |
| `CurrentRecordContext`, `toCurrentRecord` | Lets the app's own code find your form with `useCurrentRecord`                       |
| `CurrentListContext`, `toCurrentList`     | Lets it find your list with `useCurrentList`                                         |

**Without a page**

| Name                                     | What it is for                                                      |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `saveRecord`, `deleteRecords`            | One save, or several deletes, with the errors of the server read    |
| `runWorkflow`                            | Starts a workflow and waits for it, outside React                   |
| `EntityModel`                            | The manifest in one language: entities, attributes, titles          |
| `getTypeInfo`                            | The type of an attribute, however it is spelled                     |
| `getNavigationName`, `getPolyStorage`    | Where the record a lookup points at is kept                         |
| `isAllowed`                              | Whether `roles` in the manifest let the user see something          |
| `evaluate`, `resolveFlag`, `resolveText` | The value of an expression, as it is, as yes or no, or as words     |
| `isExpression`                           | Whether a text in the manifest is an expression                     |
| `useExpressionScope`                     | What an expression can read: the values, the user and the functions |

## Make a kit

To build your own look, implement `UiKit` from `@eavfw/core/kit`, the only entry a kit may import.
It also has what every kit needs: table rows and headers by mouse and keyboard, tab stops, a
toolbar's arrow keys and which of its commands fit, links, field attributes and date input. To
change one component, spread a kit: `{ ...shadcnKit, Table: MyTable }`.

A preset holds the habits that are not a matter of appearance, see ADR-0011.

`@eavfw/ui-shadcn` needs Tailwind 3 with `@eavfw/ui-shadcn/tailwind-preset.cjs`, the kit's
`src/**/*.{ts,tsx}` in `content`, and `@eavfw/ui-shadcn/styles.css` imported once. Its styles only apply
inside `KitRoot`, so it can share an app with Fluent pages.

The API address and request setup come from `@eavfw/manifest`, which `EAVApp` configures today.
A complete setup is in `examples/ui-kits`, and
`docs/migrating.md` says how an app on `@eavfw/apps` moves.
