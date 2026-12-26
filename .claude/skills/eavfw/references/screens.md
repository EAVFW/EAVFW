# The UI

Your own controls, commands and pages, and how the app looks. An app from the template has a list and a form for every entity, so write code only for what the manifest cannot say.

- [screens-hooks.md](screens-hooks.md): every hook, with what goes in and what comes out
- [screens-pages.md](screens-pages.md): a list, a form and a field that work, to copy and change

An app with `@eavfw/apps` in `package.json` and no `src/Portal.tsx` is drawn by that package. What is here does not fit it, until the app is [moved to the new UI](deploy-and-update.md#move-to-the-new-ui). Ask before you begin that.

## Choose the smallest thing

| The user wants | Take |
| --- | --- |
| Other columns, fields, filters, tabs or rules | The manifest only: [manifest.md](manifest.md) |
| One field drawn another way | [A control](#a-control-for-a-field) |
| One column, or a list as cards or a calendar | [A cell or a view](#a-cell-or-a-view-for-a-list) |
| A button | The manifest when it fills in a value or starts a workflow. Otherwise [a command](#a-command) |
| To stop a save, or ask first | [A check](#a-function-for-rules-and-a-check-before-saving) |
| Numbers on a start page, or something of your own in a tab | [A panel](#a-panel-or-a-dashboard) |
| Something no list or form can show | [A page](#a-page-of-your-own) |
| Other colours, another logo or font | [The look](#the-look) |
| All of it another way | [A whole UI](screens-pages.md#a-whole-ui-of-your-own) |

## The steps

1. **The names.** `dotnet eavfw show deal` has the attributes with their logical names, and the views and the forms. If one is missing, add it in the manifest first, and do not make up for it in the UI.
2. **The place.** Files of your own go in `apps/Crm.Portal/src/extensions`. `index.ts` there gives each a name, and the manifest says where the name is used.
3. **The code.** Take the nearest sample here or in [screens-pages.md](screens-pages.md).
4. **The checks.** `dotnet eavfw generate` comes first, because ESLint reads the names in the complete manifest. Then:
   ```bash
   npm run type-check --prefix apps/Crm.Portal
   npm run lint --prefix apps/Crm.Portal
   ```
   Is `lint` not in `package.json`? Run `npm install --save-dev eslint @eavfw/eslint-plugin` in `apps/Crm.Portal`, write `eslint.config.mjs` as in [Take the tool](deploy-and-update.md#take-the-tool-eavfw), and add `"lint": "eslint . --max-warnings 0"`.
5. **Look at it** at the address of `crm-portal-next-dev`, as in [What to try](#what-to-try).

## Add something of your own

A name in the code, and the same name in the manifest:

```tsx
// src/extensions/index.ts
import type { Extensions } from '@eavfw/core';

import { DealCards } from './DealCards';
import { SalesToday } from './SalesToday';
import { StageBadge } from './StageBadge';
import { Stars } from './Stars';
import { WinCommand } from './WinCommand';

export const extensions: Extensions = {
  controls: { Stars },
  cells: { StageBadge },
  views: { DealCards },
  panels: { SalesToday },
  commands: { win: WinCommand },
  functions: { isLarge: ([value]) => Number(value ?? 0) > 50000 },
  checks: {
    wonNeedsValue: ({ stage, value }) =>
      stage === 2 && !value ? 'A deal that is won needs a value.' : null,
  },
};
```

There are `icons`, `layouts`, `scripts`, `refineForm` and `refineListQuery` too. See `https://docs.eavfw.com/ui/extensions.md`. Load something heavy when it is shown: `Drawing: lazy(() => import('./Drawing'))`.

### A control for a field

`"control": "Stars"` on the field in `columns` of the form.

```tsx
// src/extensions/Stars.tsx
import type { CustomControlProps } from '@eavfw/core';

const STARS = [1, 2, 3, 4, 5];

export function Stars({ label, value, onChange, readOnly }: CustomControlProps) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          aria-label={`${star} of ${STARS.length}`}
          aria-pressed={star === value}
          onClick={() => onChange(star)}
        >
          {star <= Number(value ?? 0) ? '★' : '☆'}
        </button>
      ))}
    </fieldset>
  );
}
```

- `value` is what is stored: the number of a choice, the text of a date. `onChange(null)` empties it.
- `values` has the other fields, by logical name.
- When a field of the kit does most of it, hand the props on, and the label and the errors come along: `<kit.TextField {...props} value={…} onChange={…} />`, with `const { kit } = useEav()`.
- Around an input that is not the kit's, put `<kit.FieldFrame>`, as in [Replace one part](#replace-one-part).

### A cell or a view for a list

`"control": "StageBadge"` on a column of a view, and `"control": "DealCards"` on a view. Search, commands and pages stay. With `"type": "DealCards"` on the view, yours has the whole room.

```tsx
// src/extensions/StageBadge.tsx
import type { CellProps } from '@eavfw/core';

export function StageBadge({ text, value }: CellProps) {
  return <span className={`stage stage-${String(value)}`}>{text}</span>;
}
```

```tsx
// src/extensions/DealCards.tsx
import { useNavigation } from '@eavfw/core';
import type { ListViewProps } from '@eavfw/core';
import { followLink } from '@eavfw/core/kit';

export function DealCards({ list }: ListViewProps) {
  const { navigate, recordUrl } = useNavigation();
  return (
    <ul>
      {list.records.map((record) => {
        const href = recordUrl('deal', record.id);
        return (
          <li key={record.id}>
            <a href={href} onClick={followLink(() => navigate(href))}>
              {String(record.name ?? '')}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
```

A view fetches one page of records. Give it `"paging": { "pageSize": 100 }` in the manifest when a calendar or a board needs more, and say on the page how many there are in all.

### A command

`"ribbon": { "win": {} }` on the form or the view.

```tsx
// src/extensions/WinCommand.tsx
import { useCommand, useCurrentRecord, useMessages } from '@eavfw/core';

export function WinCommand() {
  const record = useCurrentRecord();
  const { show } = useMessages();
  const win = async () => {
    record?.setValue('stage', 2);
    const result = await record?.save();
    if (result?.ok) show({ key: 'won', intent: 'success', title: 'Deal won' });
  };
  useCommand({ key: 'win', label: 'Mark as won', onRun: win });
  return null;
}
```

- What the component returns is drawn on the page, so one that asks something returns a dialog.
- On a list, `useCurrentList()` has `selectedIds`.
- `visible` and `roles` on the entry in the `ribbon` decide who sees it. Do not test the role in the code.
- Look first at [A command](manifest-patterns.md#a-command) in the manifest, which needs no code.

### A panel or a dashboard

`"control": "SalesToday"` on a tab, a section, a step of a wizard or a dashboard.

```tsx
// src/extensions/SalesToday.tsx
import { useNavigation, useRecordCount } from '@eavfw/core';

export function SalesToday() {
  const { listUrl, navigate } = useNavigation();
  const { count, error } = useRecordCount({ entityName: 'deal', filter: 'stage eq 2' });
  if (error) return <p role="alert">{error.message}</p>;
  return (
    <button type="button" onClick={() => navigate(listUrl('deal'))}>
      {count ?? '…'} deals won
    </button>
  );
}
```

A dashboard is an entry under `dashboards` in the manifest, as in [The menu](manifest-patterns.md#the-menu). It is at `/dashboards/<name>/`. The app opens the first page of the menu, so a dashboard with `order` 0 in the first group is the start page. In a form, `useCurrentRecord()` gives the record around the panel.

### A function for rules, and a check before saving

- **A function** is used in rules, as `"visible": "@isLarge(formvalue('value'))"`. It runs every time the form is drawn: keep it quick, and let it depend only on what it is given.
- **A check** is named by `"scripts": { "preSave": "wonNeedsValue" }` on the form. A text stops the save and is shown, and `null` lets it go on.
- To ask first, let the check wait for the answer:

```tsx
// src/extensions/sureWhenLost.ts
import type { SaveCheck } from '@eavfw/core';

export const sureWhenLost: SaveCheck = ({ stage }) =>
  stage !== 3 || window.confirm('Save this deal as lost?') ? null : 'The deal is not saved.';
```

Give it a name under `checks` too. A check only works in this form. A rule that must always hold, also for the API and for other forms, is [a plugin](server-code.md#a-plugin) on the server.

### Names that nobody draws

A name in the manifest without code shows a message on the page, or nothing at all. `findGaps` finds them all:

```tsx
// src/extensions/gaps.ts
import { findGaps, knownNames } from '@eavfw/core';

import { kit } from '../look';
import { manifest } from '../manifest';
import { extensions } from '.';

/** Each is a name the manifest uses and nobody has written. */
export const gaps = findGaps(manifest, knownNames(extensions, kit)).map(
  ({ kind, entityName, path, detail }) => [kind, entityName, ...path, detail].join(' '),
);
```

Look at `gaps` once in the browser, or keep it as a test, and delete the file if the user did not ask for it.

## A page of your own

[A page in the app](screens-pages.md#a-page-in-the-app) is a component and one line in `src/pages` that gives it an address. The top bar and the menu are around it. Start from the nearest file, keep the calls to the hooks, and change how it looks. The names in the last column are in [examples/own-ui](https://github.com/EAVFW/EAVFW/tree/main/examples/own-ui), which has a whole small app.

| You want | Use | In the example |
| --- | --- | --- |
| A list, a table, cards | `useRecordList`, `formatValue` | `TaskList.tsx`, `listAddress.ts` |
| A new record or an open one | `useRecordForm`, `useSaveAndGo` | `TaskForm.tsx` |
| A field | `field.kind`, `controlProps`, `focusProps` | `TaskField.tsx` |
| A lookup | `useLookup`, `useLookupFilter`, `useLookupKeys` | `LookupField.tsx` |
| A board, a value changed in a list | `useRecordChanges` | `TaskBoard.tsx` |
| A number, "12 open" | `useRecordCount` | `TaskApp.tsx` |
| To delete | `useDelete` | `DeleteQuestion.tsx` |
| To ask about unsaved changes | `useUnsavedChanges` | `UnsavedQuestion.tsx` |
| The commands of the manifest | `useCommandScope`, `<CommandScope>` | `Toolbar.tsx`, `AddHourCommand.tsx` |
| A menu | `buildNavigation` | |
| Links and addresses | `useNavigation` | `Link.tsx` |
| Words such as Save and Loading | `texts` of `useEav` | everywhere |

For the look, `const { kit } = useEav()` has the buttons, sections and messages of the app. Use them for a page among the others. A page outside the frame has a style sheet of its own. When the user has not said how it should look, choose something plain and say so.

### Every page must

- **Loading:** show `texts.loading` while `isLoading`. An empty list is something else: no records, not loading and no error. Then show `texts.noRecords`.
- **What could not be fetched:** show `list.error.message` or `form.loadError.message` in an element with `role="alert"`.
- **No access:** show `texts.noAccess` when `list.isHidden`.
- **Fields:** draw those in `form.tabs`, and do not name them in the code. `field.required` and `field.readOnly` change while the user types.
- **Errors at a field:** show `form.errors.fields[field.logicalName]` beside it, in an element with the id `` `${id}-errors` ``, which `controlProps` points at.
- **Other errors:** when `form.outcome` is `failed`, show `texts.notSaved`, `form.errors.general` and the errors of fields that are not drawn. Move the focus to the first field that is wrong.
- **Saved:** say so when `form.outcome` is `saved`. Turn the button off while `isSaving`.
- **Unsaved changes:** ask with `useUnsavedChanges`, once on a page with a form. There are three answers: save and go on, leave, stay.
- **The address** decides what is open. Go to `recordUrl` with `navigate` or a link, and do not keep the open record in `useState`. Then Back works.
- **Everyone can use it:** a `<label>` for every control, a `<button>` for what acts, with `type="button"` unless it saves the form, an `<a href>` for what goes somewhere, a focus one can see, all of it with the keyboard, and nothing said by colour alone.

### Never

- `fetch` or axios to `/api`. `/.auth/me` is the only request to write yourself, and the app has it in `src/useSignedInUser.ts`.
- Your own check of what is required, too long or not a number. `form.save()` checks by the manifest, and the server has the last word.
- Labels, choices, dates and numbers written in the code. Use `field.label`, `field.options` and `formatValue`.
- A test of the user's role to hide a button. Put `roles` on the command in the manifest.
- An import from inside a package, such as `@eavfw/core/src/…`.
- A lookup compared with an id without `isId: true` in `setFilter`. It finds nothing.
- A choice compared with its text. It is a number: `stage eq 1`.
- A way around it when no hook does what you need. Say what is missing.

## The look

The look is in one place, the root of the kit, and neither the manifest nor the pages know about it. In an app from the template it is `apps/Crm.Portal/src/look.tsx`. Which kit it is, you see on its imports: `@eavfw/ui-shadcn` or `@eavfw/ui-fluent`.

**After each change** look at a list, a form and a dialog, in light and in dark, and measure that text has a contrast of at least 4.5 to 1 to what is behind it. Tell the user the numbers.

### Colours, shadcn

Make `src/theme.css`, and import it in `src/pages/_app.tsx` **below** `@eavfw/ui-shadcn/styles.css`. Above it, the colours of the kit win.

```css
.eavfw-shadcn {
  --primary: 175 77% 26%;
  --primary-foreground: 0 0% 100%;
  --ring: 175 77% 30%;
}

/* Dark, twice: when the app says so, and when the user's computer does. */
.eavfw-shadcn[data-theme='dark'] {
  --primary: 173 60% 60%;
  --primary-foreground: 175 80% 8%;
  --ring: 173 60% 60%;
}

@media (prefers-color-scheme: dark) {
  .eavfw-shadcn[data-theme='system'] {
    --primary: 173 60% 60%;
    --primary-foreground: 175 80% 8%;
    --ring: 173 60% 60%;
  }
}
```

A colour is hue, saturation and lightness, without `hsl()` around it. Change a colour and that of the text on it together. The other variables are `--background`, `--card`, `--sidebar`, `--accent`, `--muted`, `--destructive`, each with `…-foreground` where it has text, and `--border`, `--input`, `--success`, `--warning`, `--overlay` and `--radius` for the corners. See `https://docs.eavfw.com/ui/theming.md`.

### Colours, Fluent

In `look.tsx`, give `FluentRoot` a `theme`. `createLightTheme(brand)` from `@fluentui/react-components` makes one from sixteen shades of a colour, `10` the darkest and `160` the lightest. `topBarTheme` is for the bar at the top and the menu.

### Light and dark

- **shadcn:** `<KitRoot theme="system">` follows the computer of the user. `"light"` and `"dark"` are always so.
- **Fluent:** it does not switch by itself. Give `FluentRoot` `webDarkTheme` or `webLightTheme`, by `matchMedia('(prefers-color-scheme: dark)')` and its `change` event.

### Logo, name and language

- The logo is `src/logo.svg`. It is on the sign-in page and in the top bar.
- The name is `title` of the app under `apps` in the manifest, and `appTitle` in `src/settings.ts` before anyone has signed in.
- The language is `locale` in `src/settings.ts`: `1033` is English and `1030` is Danish. The names in the manifest need [a translation](manifest.md#languages).

### One field or section

In the manifest, on the field in the form: `"styles": { "container": { "background": "hsl(50 100% 88%)", "color": "hsl(0 0% 10%)" } }`. `container` is the whole field, and `field` its label and control. Set the colour of the text too, or it cannot be read in a dark theme. When many places should change, change the theme or replace the part.

### Habits

`preset` in `look.tsx` decides what is not a matter of look: rows on a page, one click or two to open a record, the format of dates. `modernPreset` is for new apps, and `classicPreset` for people who come from an app with `@eavfw/apps`. Change one habit with `{ ...modernPreset, rowsPerPage: 50 }`.

### Replace one part

A kit is an object of components. Put your own in the place of one, and every list and form uses it:

```tsx
// src/myKit.tsx
import { controlProps } from '@eavfw/core/kit';
import type { TextFieldProps, UiKit } from '@eavfw/core/kit';
import { shadcnKit } from '@eavfw/ui-shadcn';

const { FieldFrame } = shadcnKit;

/** The frame has the label, the help and the errors. The input is yours. */
function TextField({ value, onChange, format, ...field }: TextFieldProps) {
  return (
    <FieldFrame {...field}>
      <input
        {...controlProps(field)}
        className="my-input"
        type={format ?? 'text'}
        readOnly={field.readOnly}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
      />
    </FieldFrame>
  );
}

export const myKit: UiKit = { ...shadcnKit, name: 'my-kit', TextField };
```

Then `export { myKit as kit } from './myKit'` in `look.tsx`. The types say what each part gets: `PageHeaderProps`, `TableProps`, `ButtonProps`. A part only draws: words come as props, it calls the function it was given, it never fetches, and `null` means that there is nothing to draw. The header of a record is `PageHeader`, and its buttons are in `CommandBar`.

### Change the kit

1. List what must be written again: files in `src` that import from `@eavfw/ui-shadcn`, `@eavfw/ui-fluent` or `@fluentui`. What draws with `useEav().kit` keeps working.
2. Make an app beside this one with the other kit, `dotnet new eavfw … --ui fluent`, and take its `src/look.tsx`.
3. Install the packages of the other kit in `apps/Crm.Portal`, with the versions the new app has.
4. The line with `@eavfw/ui-shadcn/styles.css` in `src/pages/_app.tsx`, `tailwind.config.js` and `postcss.config.js` belong to shadcn. Take them out for Fluent, or copy them from the new app for shadcn.
5. Delete the app you made for this.

### A kit of your own

For a design system that several apps share. Read `https://docs.eavfw.com/ui/make-a-kit.md`. Work in a copy of [the repository](https://github.com/EAVFW/EAVFW), begin with a copy of the kit that is closest, and change one part at a time. Do a list and a simple form first, show them, and go on when the user agrees. `packages/kit-contract` tests a kit, and `packages/showcase` draws every part.

### The ready UI in a Next app without it

`https://docs.eavfw.com/ui/ready-made-ui.md` has the steps: install the core and a kit, let Next compile them with `transpilePackages`, the styles, one component and one page that takes every address below `/crm`. The other pages stay as they are.

## What to try

At `crm-portal-next-dev`, and tell the user what you saw for each that applies:

- search, open a record and press Back: the search is still there
- filter by a lookup: the right records are there
- save with a required field empty: the field says so, and has the focus
- save when the server says no: the message is shown, and what was typed is still there
- leave with unsaved changes, by a link and by Back: you are asked both times
- delete: you are asked first
- all of it with the keyboard, and in a narrow window
- sign in as a user without the role

Say which you could not try. Do not write that they work.
