# ADR-0011: Behaviour presets in the core

## Status

Proposed

## Context

Existing apps should keep their habits when they update, while a new look may choose its own. That
is not only about looks: page size, date format and what opens a row are decided by the core, and
ADR-0006 forbids the core to know which kit is in use.

## Decision

`EavProvider` takes a `preset`: a plain, typed object with eleven settings. The core exports two, and
an app may spread one and change a value. Kits never read it. The provider requires it, so no app
changes behaviour by accident.

| Setting             | What it decides                                   | `classicPreset` | `modernPreset`       |
| ------------------- | ------------------------------------------------- | --------------- | -------------------- |
| `rowsPerPage`       | Rows on a page of a list                          | 100             | 25                   |
| `openRowOn`         | What opens a row; Enter always does               | `doubleClick`   | `click`              |
| `headerClickSorts`  | A click on a column header sorts                  | no              | yes                  |
| `showListTitle`     | The title of a list is visible                    | no              | yes                  |
| `showListSearch`    | A list has a search box                           | no              | yes                  |
| `showSystemColumns` | A list without a view has the key and row version | yes             | no                   |
| `cellFormat`        | Dates, numbers and yes/no in lists                | `fixed`         | `local`              |
| `commandWords`      | Language of commands, pager and column panel      | `english`       | `app`                |
| `defaultForm`       | Form for an entity that has none                  | `allAttributes` | `editableAttributes` |
| `sectionTitles`     | Titles of form sections are visible               | no              | yes                  |
| `showChoiceHint`    | An empty choice shows a hint                      | no              | yes                  |

1. Everything else behaves the same in both, as existing apps do today.
2. The column panel exists in both. With `headerClickSorts` it opens from its own button; without,
   from the header.
3. Texts from the manifest win over built-in ones. All sentences outside `commandWords` follow the
   app's language in both presets, and so do buttons in dialogs.
4. A preset is independent of the kit. Fluent with `modernPreset` must work.

| Rule                        | Checked by                                |
| --------------------------- | ----------------------------------------- |
| Core never reads `kit.name` | `no-restricted-syntax`                    |
| Both presets are complete   | The type `Preset` has no optional members |
| Each setting has an effect  | One test for each setting                 |

## Consequences

### Positive

- An update keeps its habits, and an app can move one setting at a time.
- The same kit can be shown with both presets.

### Negative

- Eleven settings to test.

### Neutral

- When no app needs `classicPreset`, it can be deleted without touching a kit.
