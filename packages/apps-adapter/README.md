# @eavfw/apps-adapter

Controls, commands and views an app has registered with `@eavfw/apps`, in the new UI. Use it to move
one of them at a time.

```tsx
import '../components/registerAll'; // your RegisterControl, RegistereRibbonButton and so on
import { mergeExtensions } from '@eavfw/core';
import { adaptRegistrations } from '@eavfw/apps-adapter';

const extensions = mergeExtensions(adaptRegistrations(), {
  commands: { approve: ApproveCommand }, // moved: this one wins
});
```

Call it once, after everything is registered. Keep the `UserProvider` of `@eavfw/apps` around the app as
long as old code calls `useUserProfile`. Layouts and themes are not taken along: give the app's own in
`extensions.layouts`, and the theme to the root of the kit.

The buttons of old code keep their icons and titles. For an icon the manifest names, take the old one
or draw your own; `findGaps` lists the names that are missing.

```tsx
const extensions = { icons: { Calendar: adaptIcon('Calendar'), Send: SendIcon } };
```

The hooks of `@eavfw/apps` and `@eavfw/forms` answer inside old code. In new code use these:

| Old                                                 | New                                                        |
| --------------------------------------------------- | ---------------------------------------------------------- |
| `useRibbon().registerButton`                        | `useCommand`                                               |
| `useRibbon().events.emit('onSave')`, `saveComplete` | `await useCurrentRecord().save()`                          |
| `useEAVForm`, `useFormChangeHandlerProvider`        | `useCurrentRecord`                                         |
| `useSelectionContext`                               | `useCurrentList().selectedRecords`                         |
| `useModelDrivenViewContext().mutate`                | `useCurrentList().reload`                                  |
| `useMessageContext`                                 | `useMessages`                                              |
| `useProgressBarContext`                             | `useTask`                                                  |
| `runWorkflow`, `RegisterWorkflowRibbonButton`       | `useWorkflow`, `<WorkflowCommand>`                         |
| `SimpleDialog`                                      | `useConfirm` for a question, `<ActionDialog>` for the rest |
| `commands` of `ModelDrivenGridViewer`               | `useCommand` in a view that draws `<RecordTable>`          |
