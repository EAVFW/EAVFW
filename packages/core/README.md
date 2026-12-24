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

| In a command                | Use                                                              |
| --------------------------- | ---------------------------------------------------------------- |
| The form around it          | `useCurrentRecord`: `values`, `setValue`, `save`, `reload`       |
| The list and what is chosen | `useCurrentList`: `selectedRecords`, `reload`                    |
| Tell or ask the user        | `useMessages`, `useConfirm`, or `<ActionDialog>` around your own |
| Work that takes time        | `useTask`, which keeps the progress bar on                       |
| Needs the record saved      | `const saved = await record.save()`, then go on with `saved.id`  |

`useCommand` works in anything on a page: a tab, a field, or a view that draws `<RecordTable>` itself.
ADR-0012 has the other kinds. Controls and commands registered with `@eavfw/apps` work through
`adaptRegistrations` from `@eavfw/apps-adapter`.

## Draw a page yourself

Leave `kit` out and use the hooks. They have the roles, the checks and the saving:

```tsx
function MyTasks() {
  const { records, setSearch, setPage } = useRecordList({ entityName: 'task' });
  const { recordUrl } = useNavigation();
  return records.map(({ id, name }) => (
    <a key={id} href={recordUrl('task', id)}>
      {name}
    </a>
  ));
}
```

`useRecordForm` is the same for one record, `useWizardSteps` for a wizard, and `useCommandScope` gives
the commands. `src/ownUi.browser.test.tsx` is a small app made this way.

## Make a kit

To build your own look, implement `UiKit` from `@eavfw/core/kit`, the only entry a kit may import.
It also has what every kit needs: table rows and headers by mouse and keyboard, tab stops, a
toolbar's arrow keys and which of its commands fit, links, field attributes and date input. To
change one component, spread a kit: `{ ...shadcnKit, Table: MyTable }`.

A preset holds the eleven choices about behaviour that are not a matter of appearance.

`@eavfw/ui-shadcn` needs Tailwind 3 with `@eavfw/ui-shadcn/tailwind-preset.cjs`, the kit's
`src/**/*.{ts,tsx}` in `content`, and `@eavfw/ui-shadcn/styles.css` imported once. Its styles only apply
inside `KitRoot`, so it can share an app with Fluent pages.

The API address and request setup come from `@eavfw/manifest`, which `EAVApp` configures today.
A complete setup is in `examples/ui-kits`.
