---
name: eavfw-own-ui
description: Build or change a screen of your own in an EAVFW app - a list, a form, a control, a board, a dashboard, a start page or a whole UI - in plain React on the hooks of @eavfw/core, which fetch, check, save and know what the user may do. Use for any page, component or design in an app on EAVFW, also when the person only says "make a page for our customers".
user_invocable: true
---

# Build your own UI on EAVFW

You draw. The hooks of `@eavfw/core` read the manifest, fetch, search, check, save, translate and leave out what the user has no role for. If you are about to write one of those yourself, look for the hook first.

- [reference/pages.md](reference/pages.md): a list, a form and a field that work, to copy and change
- [reference/hooks.md](reference/hooks.md): every hook you are likely to need, with what goes in and what comes out

## 1. Find what is there

1. **The names.** Read the entity in `src/<Namespace>.Models/obj/manifest.g.json`: its key, `logicalName`, attributes, views and forms. If a view or a form is missing, add it first with `/eavfw-manifest`. Do not make up for it in the UI.
2. **The place.** An app from the template has `src/Portal.tsx`, which gives every page the hooks, the top bar and the navigation. Put your component in `src/extensions`, and one line in `src/pages` that makes the address. Do not set up `EavProvider` again. A single control or command needs no page: `src/extensions/README.md` says how. For a whole UI without the top bar and the navigation, and for an app without `src/Portal.tsx`, see `reference/pages.md`.
3. **The example.** `examples/own-ui` in `https://github.com/EAVFW/EAVFW` has every page below. Read its `AGENTS.md` and `README.md`, and copy the files you need to a folder of your own in `src/extensions`, without the tests. If you cannot reach it, say so, and use `reference/pages.md`.
4. **The look.** `const { kit } = useEav()` has the buttons, sections and messages of the app, in shadcn/ui or Fluent UI. Use them for a page among the others, and the styles the app has. For a look of its own, when the person has not said anything, choose a plain one in one style sheet, and say so.

## 2. Build it

Start from the nearest file, keep the calls to the hooks, and change how it looks.

| You want                               | Use                                                              | In `own-ui`                         |
| -------------------------------------- | ---------------------------------------------------------------- | ----------------------------------- |
| A list, a table, cards                 | `useRecordList`, `formatValue`                                   | `TaskList.tsx`, `listAddress.ts`    |
| A new record or an open one            | `useRecordForm`, `useSaveAndGo`                                  | `TaskForm.tsx`                      |
| A field                                | `field.kind`, `controlProps` and `focusProps`                    | `TaskField.tsx`                     |
| A lookup                               | `useLookup`, `useLookupFilter`, `useLookupKeys`                  | `LookupField.tsx`                   |
| A board, a value changed in a list     | `useRecordChanges`                                               | `TaskBoard.tsx`                     |
| A number, "12 open"                    | `useRecordCount`                                                 | `TaskApp.tsx`                       |
| To delete                              | `useDelete`                                                      | `DeleteQuestion.tsx`                |
| To ask about unsaved changes           | `useUnsavedChanges`                                              | `UnsavedQuestion.tsx`               |
| A toolbar with the manifest's commands | `useCommandScope`, `<CommandScope>`                              | `Toolbar.tsx`, `AddHourCommand.tsx` |
| A menu                                 | `buildNavigation`                                                |                                     |
| Links and addresses                    | `useNavigation`: `recordUrl`, `createUrl`, `listUrl`, `navigate` | `Link.tsx`                          |
| Words such as Save and Loading         | `texts` of `useEav`                                              | everywhere                          |

`controlProps`, `focusProps` and `useLookupKeys` come from `@eavfw/core/kit`, the rest from `@eavfw/core`. `EAVClientProvider` comes from `@eavfw/manifest`.

## 3. Every page must

- **Loading:** show `texts.loading` while `isLoading`. An empty list is something else: `records.length === 0` when it is neither loading nor failed. Then show `texts.noRecords`.
- **What could not be fetched:** show `list.error.message`, or `form.loadError.message`, in an element with `role="alert"`.
- **No access:** show `texts.noAccess` when `list.isHidden`.
- **Required and read-only fields:** use `field.required` and `field.readOnly`. They change while the user types, by the rules in the manifest. Do not name the fields in the code; draw those in `form.tabs`.
- **Errors at a field:** show `form.errors.fields[field.logicalName]` beside it. Give the element with the text the id that `controlProps` points at, `` `${id}-errors` ``.
- **Other errors:** when `form.outcome` is `failed`, show `texts.notSaved`, `form.errors.general`, and the errors of fields that are not drawn. Move the focus to the first field that is wrong.
- **Saved:** tell the user when `form.outcome` is `saved`. Turn the button off while `isSaving`. When an empty form takes the place of the saved one, its outcome goes with it: show a message with `useMessages` in `onStartOver`, as in `reference/pages.md`.
- **Unsaved changes:** on every page with a form, ask with `useUnsavedChanges`, once on a page. It has three answers: save and go on, leave, stay.
- **The address** decides what is open. Go to `recordUrl` with `navigate` or a link, and do not keep the open record in `useState`. Then Back works, and the question about unsaved changes is asked.
- **Everyone can use it:** a `<label>` for every control, a `<button>` for what acts, with `type="button"` unless it saves the form, and an `<a href>` for what goes somewhere, a visible focus, all of it with the keyboard, and nothing said by colour alone.

## 4. Never

- `fetch` or axios to `/api`. The one request you may write is `/.auth/me`, for who is signed in.
- Your own check for required fields, lengths or numbers. `form.save()` checks everything by the manifest, and the server has the last word.
- Labels, choices, dates and numbers written or formatted in the code. Use `field.label`, `field.options` and `formatValue`.
- A test of the user's role to hide a button. Put `roles` on the command in the manifest, and draw what `useCommandScope` gives you.
- Your own translation of an error from the server.
- An import from inside a package, such as `@eavfw/core/src/…`.
- A lookup compared with an id without `isId: true` in `setFilter`. It finds nothing.
- A workaround when no hook does what you need. Say what is missing.

## 5. Check it

1. Run the type check of the app, `npx tsc --noEmit` in its folder. It must have no errors.
2. Search your files for `fetch(`, `axios` and `@eavfw/core/`. Only `/.auth/me` and `@eavfw/core/kit` may turn up.
3. Try it in the browser, with **Open the app with hot reload** in the Aspire dashboard, and tell the person what you saw for each:
   - search, open a record and press Back: the search is still there
   - filter by a lookup: the right records are there
   - save with a required field empty: the field says so, and has the focus
   - save when the server says no: the message is shown, and what was typed is still there
   - leave with unsaved changes, by a link and by Back: you are asked both times
   - stop the server and load the page: there is a message, and not an empty list
   - delete: you are asked first
   - do it all with the keyboard, and on a narrow screen
   - sign in as a user without the role. `sam@example.test` has none in a new app, and `/add-test-users` makes others

Say which of these you could not try. Do not write that they work.
