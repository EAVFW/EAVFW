# @eavfw/eslint-plugin

Rules for the frontend of an EAVFW app. A message says what is wrong, why it matters and what to
write instead, so a person or a coding agent can go on from it.

## Set it up

In the folder of the app, e.g. `apps/Crm.Portal`:

```sh
npm install --save-dev eslint @eavfw/eslint-plugin
```

`eslint.config.js`, or `eslint.config.mjs` when `package.json` does not say `"type": "module"`:

```js
import eavfw from '@eavfw/eslint-plugin';

export default [...eavfw.configs.recommended];
```

Then `npx eslint . --max-warnings 0`. The parser for TypeScript comes with the package.

`next build` of Next.js 14 does not read this kind of configuration, so run ESLint as a step of its own.

## Rules

| Rule                                | What it finds                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `@eavfw/code-names-unknown-field`   | An entity, field, column, view, form, app or dashboard that is not in the manifest |
| `@eavfw/choice-compared-with-text`  | A filter that compares a choice with its text, where its number is needed          |
| `@eavfw/lookup-filter-without-isid` | A filter that compares the name of a lookup with an id                             |
| `@eavfw/api-call-past-core`         | `fetch`, `axios` or `useSWR` on the API, where a hook of `@eavfw/core` does it     |
| `@eavfw/import-from-inside-package` | An import of a file inside an `@eavfw` package                                     |
| `react-hooks/rules-of-hooks`        | A hook in a condition or a loop                                                    |
| `react-hooks/exhaustive-deps`       | A value that is missing in the list of an effect (a warning)                       |

`code-names-unknown-field` also says when an id is given to `customer`, the record behind a lookup, and
not to `customerid`.

An endpoint the app has made itself is allowed by the start of its address:

```js
export default [
  ...eavfw.configs.recommended,
  { rules: { '@eavfw/api-call-past-core': ['error', { allow: ['/api/reports/'] }] } },
];
```

## The manifest

The first three rules read `src/{Name}.Models/obj/manifest.g.json`, found from the file and upwards.
`dotnet eavfw generate` makes it. When there is none, the rule says that the names were not checked. For a file
in another place:

```js
export default [
  ...eavfw.configs.recommended,
  { settings: { eavfw: { manifest: '../../src/Crm.Models/obj/manifest.g.json' } } },
];
```

## What it does not see

- Types. A record is followed from `useRecordList`, `useRecordForm` and `useCurrentRecord` through the
  code of one file. Where the entity is not known, only a key written as a field is found, such as
  `record.Stage` for `record.stage`.
- Views and forms that code adds to the manifest. Turn the rule off on that line, and say why.
- Names that are put together when the code runs.

## This package is JavaScript

The other packages are TypeScript that the app compiles. ESLint loads a plugin as it is, so this one
is CommonJS.
