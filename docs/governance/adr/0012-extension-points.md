# ADR-0012: One way for an app to add its own code

## Status

Proposed

## Context

An app adds controls, commands, tabs and pages of its own to what the manifest describes. That code
must work in every kit, and an app must be able to move to the core one screen at a time. An app may
also want to draw a page entirely by itself and still use the logic of the core.

## Decision

`EavProvider` takes `extensions`: one plain object with a record for each kind of thing the manifest can
name. An entry goes from that name to a component or a function. Nothing registers itself when it is
imported; `mergeExtensions` puts several objects together, and the last one wins.

| Member            | Named in the manifest by                                  |
| ----------------- | --------------------------------------------------------- |
| `controls`        | `control` on a field                                      |
| `cells`           | `control` on a column of a view                           |
| `panels`          | `control` on a tab, a section, a wizard step, a dashboard |
| `views`           | `control` or `type` on a view                             |
| `commands`        | A key in a `ribbon`                                       |
| `checks`          | `scripts.preSave` on a form                               |
| `scripts`         | `scripts.onInit` on a form                                |
| `icons`           | `iconName` anywhere                                       |
| `layouts`         | The layout of a page                                      |
| `functions`       | `@name()` in an expression                                |
| `refineForm`      | Nothing: one function that may change a form              |
| `refineListQuery` | Nothing: one function that may change a list's query      |

1. A command is a component that calls `useCommand`. It can use every hook, and what it returns, such
   as a dialog, is drawn on the page. There is no event bus.
2. App code reads and changes things through the hooks in `packages/core/src/hooks`. They are the
   whole public surface together with `useRecordList`, `useRecordForm` and `useWizardSteps`.
3. Logic sits in hooks and functions, never only in a component. The components of the core use the
   same hooks. `kit` may be left out for an app that draws everything itself.
4. A component may be `lazy(() => import(...))`. The core waits for it with the kit's `Loading`, so a
   heavy editor is fetched when it is shown. The core and the kits import none.
5. There is one evaluator for expressions, `evaluate`. It is synchronous and has no side effects. What
   cannot be worked out leaves the item visible and is reported by `findGaps`.
6. HTML from the manifest or the server is drawn by `HtmlBlock` alone, which cleans it with DOMPurify.
   Writing a cleaner of our own would be less safe, so this is the core's one dependency besides
   `@eavfw/manifest`.
7. `@eavfw/apps-adapter` turns what is registered with `@eavfw/apps` into `Extensions`. An app that is
   done moving drops the package.

| Rule                                                | Checked by                            |
| --------------------------------------------------- | ------------------------------------- |
| The core depends on nothing but what is named above | `independence.test.ts`                |
| The adapter knows no router and no kit              | `independence.test.ts`                |
| A name nobody handles is visible and reported       | `gaps.test.ts`, `wizardGaps.test.ts`  |
| A page without a kit works                          | `examples/own-ui`, in the test run    |
| The same extensions work in each kit                | `extensions.browser.test.tsx`         |
| Old registrations work in the Fluent kit            | `adaptRegistrations.browser.test.tsx` |

## Consequences

### Positive

- One object shows everything an app adds, and types say what each entry gets.
- Tests give their own object, so they do not affect each other.
- An app replaces one name at a time.

### Negative

- An app that is used to registering on import must gather its registrations in one object.
- The core has a dependency that must be kept up to date.

### Neutral

- A name that is used both on a field and on a tab is given in both records.
