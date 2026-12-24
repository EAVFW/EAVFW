# Build your own UI

A list and a form of tasks with nothing from a kit. The hooks of `@eavfw/core` read the manifest,
fetch, check and save; the components here only draw. `TaskApp.browser.test.tsx` runs it.

```tsx
<EAVClientProvider baseUrl="/api">
  <EavProvider
    manifest={manifest}
    preset={classicPreset}
    navigation={navigation}
    appName="DefaultApp"
    user={user}
    extensions={extensions}
  >
    <TaskApp />
  </EavProvider>
</EAVClientProvider>
```

`EAVClientProvider` is from `@eavfw/manifest`. `navigation` says what the addresses look like, see
`examples/ui-kits/nextNavigation.ts` for Next.

## What to draw, and with what

| You draw              | You ask                                                                    |
| --------------------- | -------------------------------------------------------------------------- |
| A list                | `useRecordList`: columns, records, search, sort, filters, pages, selection |
| The text of a cell    | `formatValue`                                                              |
| A form                | `useRecordForm`: tabs, values, `setValue`, errors, `save`                  |
| A lookup              | `useLookup`, and `usePolyLookup` when it can point at several kinds        |
| Several choices       | `useChoices`                                                               |
| A toolbar             | `useCommandScope`, with `<CommandScope>` around the content                |
| A menu                | `buildNavigation`                                                          |
| A wizard              | `useWizardSteps`. `useWizard` says which one is open                       |
| Messages              | `useMessages`                                                              |
| "Are you sure?"       | `useOpenQuestion`, which has what `useConfirm` asks                        |
| What a workflow needs | `useWorkflowCommand`                                                       |

- `form.tabs` is without what the rules of the manifest hide. Draw it as it is.
- `field.kind` says what a value is, `field.readOnly` and `field.required` what may be done with it.
- Errors are in `form.errors`: `fields` by logical name, `general` for the record. They are in the
  language of the app.
- `save` checks first, and sends only what has changed. It gives `{ ok: true, id }` or the errors.
- Around a form, `<CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>` lets the
  app's own commands use `useCurrentRecord`.
- Unsaved changes are yours to ask about: give `navigation.guard` a function.

## Between a kit and nothing

A page of your own can use the kit too: `const { kit } = useEav()`, then `<kit.Button>` or
`<kit.Table>`. Or keep the pages and replace one part: `{ ...shadcnKit, Table: MyTable }`.
