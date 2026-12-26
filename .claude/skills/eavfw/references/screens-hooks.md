# The hooks of @eavfw/core

Import from `@eavfw/core`, unless a heading says something else. Entities and fields are named by their logical name, `task` and `duedate`. Views, forms and columns are named by their key in the manifest, `All` and `Due Date`. `error.message` and the messages of a field are ready to be shown, in the language of the app.

## Around the page

| Name                                 | What you get                                                                                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useEav()`                           | `model`, `texts`, `user`, `navigation`                                                                                                                                        |
| `model.get('task')`                  | The entity. `model.title(entity)` is its name, `model.title(entity, true)` the name of many                                                                                   |
| `model.findField(entity, 'duedate')` | One field: `label`, `kind`, `options`, `required`. `undefined` when it is not there                                                                                           |
| `model.primaryField(entity)`         | The logical name of the field that names a record                                                                                                                             |
| `useNavigation()`                    | `homeUrl`, `listUrl(entity, view?)`, `recordUrl(entity, id)`, `createUrl(entity, values?)`, `navigate(url, { replace })`, `back()`, `getParam(name)`, `setParam(name, value)` |
| `useMessages()`                      | `messages`, `show({ key, intent, title, text, timeout })`, `close(key)`. Something on the page must draw `messages`: each has `key`, `title` and `text`                       |
| `useReload()`                        | Fetches again what is around the component                                                                                                                                    |

`setParam` changes the address without leaving the page. Use it for a search, never to open another record.

## A list

```tsx
const list = useRecordList({ entityName: 'task', viewName: 'All', pageSize: 20 });
```

| In         | What it is                                                                               |
| ---------- | ---------------------------------------------------------------------------------------- |
| `viewName` | Leave out for the first view the user may see                                            |
| `filter`   | OData with logical names, for what the user does not choose: `` `projectid eq ${id}` ``  |
| `pageSize` | Leave out for that of the view                                                           |
| `isPaused` | Fetches nothing while it is true                                                         |
| `start`    | What it begins with: `search`, `sort`, `page`, `filters`. Later changes of it do nothing |

| Out                                             | What it is                                                                       |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| `entity`, `viewName`, `isHidden`                | What is shown, and whether the user may see it                                   |
| `columns`                                       | `key`, `label`, `field`, `isPrimary`                                             |
| `records`, `total`                              | One page of them, and how many there are in all. `total` is `undefined` at first |
| `isLoading`, `isBusy`, `error`, `reload()`      | The first time, every time, what went wrong, and once more                       |
| `page`, `setPage(n)`, `pageSize`                | The first page is 0                                                              |
| `search`, `setSearch(text)`                     | It waits until the user stops typing                                             |
| `sort`, `toggleSort(logicalName)`, `setSort(…)` | `sort` has `logicalName` and `descending`                                        |
| `filters`, `setFilter(columnKey, filter)`       | `{ operator: 'equals', value: 1 }`. `null` takes it away                         |
| `selectedIds`, `select({ kind: 'toggle', id })` | For check boxes                                                                  |

- `setFilter` only works for a column of the view. For a lookup and an id: `setFilter('Project', { operator: 'equals', value: id, isId: true })`, with the key the column has in `list.columns`.
- In a `filter` of your own, a choice is compared with `eq` or `ne` and its number: `stage eq 0 or stage eq 1`. The server does not answer `lt`, `gt` or `in` for a choice. An id has no quotes around it, and a text has.
- Operators: `contains`, `equals`, `onDay`, `isEmpty`, `isNotEmpty`. `getOperators(field)` says which fit.
- `record.id` and `record.duedate` are the values. `formatValue(model, field, record, texts)` is what to show: the label of a choice, the name behind a lookup, a date.
- When a record is saved or deleted with the hooks, lists of that entity are fetched again. You do not call `reload` for it.

`useRecordCount({ entityName, viewName, filter, isPaused })` gives `count`, `undefined` until it is known, and `error`.

`useRecordChanges(list)` gives `records` to draw instead of those of the list, `change(id, { status: 1 })`, `savingIds`, and `failures` with `id` and `message`. The change is seen at once, and taken back when the server says no.

## A form

```tsx
const form = useRecordForm({ entityName: 'task', recordId });
```

| In         | What it is                              |
| ---------- | --------------------------------------- |
| `recordId` | Leave out for a new record              |
| `formName` | Leave out for the first form            |
| `defaults` | Values of a new record, by logical name |

| Out                                             | What it is                                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `tabs`                                          | `tab.columns`, their `sections`, and the `fields` of those. Hidden ones are gone already |
| `entity`, `form`, `record`                      | `record` is `undefined` or `null` until there is one                                     |
| `values`, `typed`                               | By logical name. `typed` has a number the way it was typed                               |
| `setValue(field, value)`                        | `null` empties it                                                                        |
| `setValues({ status: 1 })`                      | Several at once, by logical name                                                         |
| `setFocus(field, hasFocus)`                     | A field is checked when it is left                                                       |
| `errors.fields[logicalName]`, `errors.general`  | Lists of texts                                                                           |
| `save()`                                        | Checks, and sends what has changed. Gives `{ ok }`                                       |
| `outcome`, `dismissOutcome()`                   | `'saved'`, `'failed'` or `null`                                                          |
| `isDirty`, `isSaving`, `isLoading`, `loadError` | `isDirty`: something has changed and is not saved                                        |
| `createdId`                                     | The id a new record got                                                                  |

A `field` has `key`, `logicalName`, `label`, `kind`, `required`, `readOnly`, `isLabelHidden`, `options` (`value` and `label`), `lookupEntity`, `rows` and `format`. The kinds are `text`, `multiline`, `integer`, `decimal`, `boolean`, `choice`, `choices`, `date`, `datetime`, `time`, `file`, `lookup`, `polylookup`, and `unsupported`.

| Beside it                                       | What it does                                                                                                                                                                                                   |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useSaveAndGo(form, { onStartOver })`           | Gives `saveAndGo(goal)`. It goes on only when the save went well. `'back'`: the page before. `'record'`: the page of the new record. `'new'`: calls `onStartOver`, where you show an empty form. `null`: stays |
| `useUnsavedChanges(form)`                       | `isAsking`, `saveAndContinue()`, `leave()`, `stay()`, `isSaving`, `discard()`. Use `discard` after a delete                                                                                                    |
| `useDelete('task', ids)`                        | `isAsking`, `ask()`, `cancel()`, `confirm()`, `isDeleting`, `failures`, `dismiss()`                                                                                                                            |
| `useLookup({ entityName, selectedId, filter })` | `options`, `search`, `setSearch`, `isOpen`, `setIsOpen`, `isLoading`, `error`, `remember(option)`                                                                                                              |
| `useLookupFilter(field, form.values)`           | The `filter` for `useLookup`: the one the manifest has on the lookup, with the values of the form filled in. Without it the lookup offers every record                                                         |
| `usePolyLookup`, `useChoices`                   | For the kinds `polylookup` and `choices`                                                                                                                                                                       |
| `toNumberText(value, model.locale)`             | A number as it is written in the language of the app                                                                                                                                                           |

To begin again with an empty form, give the component that calls `useRecordForm` another `key`.

## Commands

`useCommandScope({ standard, ribbon, values })` gives `commands`: yours in `standard` and those of the manifest in `ribbon`, without what is hidden for this user and record. Draw each as a button with `label`, `isDisabled`, `isBusy` and `onRun`. Put `<CommandScope scope={scope}>` around the page. The ribbon of a form is `form.form.ribbon`, that of a view `list.entity.views?.[list.viewName]?.ribbon`.

For the commands to find the record or the list, put `<CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>` or `<CurrentListContext.Provider value={toCurrentList(list)}>` around as well.

`useCommand` is for a component with a command of your own, given to the provider as `extensions={{ commands: { addHour: AddHourCommand } }}`.

## From `@eavfw/core/kit`

| Name                                                           | What it does                                                            |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `controlProps(field)`                                          | `id` and the `aria-` attributes of a control                            |
| `focusProps(field)`                                            | For the element around the field, so that it is checked when it is left |
| `toDateInput(text, withTime)`, `fromDateInput(text, withTime)` | To and from `<input type="date">` and `datetime-local`                  |
| `useLookupKeys(…)`                                             | Arrows, Enter and Escape in a lookup. See `LookupField.tsx`             |
| `followLink(go)`                                               | `onClick` for a link that still opens a new tab with Ctrl               |

## Words in `texts`

`loading`, `noRecords`, `noAccess`, `saved`, `notSaved`, `required`, `cancel`, `close`, `yes`, `no`, `leaveTitle`, `leaveText`, `saveAndContinue`, `leave`, `stay`, `deleteTitle(count)`, `deleteText`, `notDeleted(count)`, `newRecord(name)`, `search(names)`, `commands.save`, `commands.create`, `commands.delete`, `commands.previousPage`, `commands.nextPage`, `dialog.delete`. They follow `locale` in the provider. Words of your own you write yourself.
