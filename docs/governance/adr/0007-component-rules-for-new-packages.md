# ADR-0007: Component rules for the new packages

## Status

Proposed

## Context

ADR-0006 gives us new packages. They stay easy to read only if the rules are few and a machine
checks them. `docs/governance/coding-standards.md` was written for the older packages, and its lint
rules are warnings.

## Decision

The rules apply to `packages/core`, `packages/apps-adapter`, `packages/ui-*`,
`packages/kit-contract`, `packages/showcase`, `packages/parity` and `examples/own-ui`. Older packages keep their lint warnings and are not rewritten to fit.

| #   | Rule                                                                                                                                                           | Checked by                                                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | Hooks run unconditionally, are named `use...` and list every dependency                                                                                        | `eslint-plugin-react-hooks`                                       |
| 2   | Each piece of state has one owner. Record, selection, filters and open tab belong to the core. A kit keeps only what no one else needs, such as an open menu   | Contract suite, review                                            |
| 3   | No event bus. Timers only through `data/timers.ts`, `useDebounced.ts` and `useProgress.ts`. A function returns a typed result; it does not log and return null | `no-restricted-globals`, `no-restricted-properties`, `no-console` |
| 4   | At most 400 lines a file and 120 a function, blank lines and comments not counted. Complexity at most 20. Test files have no limit on function length          | `max-lines`, `max-lines-per-function`, `complexity`               |
| 5   | Importing a module changes nothing: no top-level `let` and no bare statement at the top level. `makeStyles`, `cva` and `createContext` are fine                | `no-restricted-syntax`                                            |
| 6   | Imports go kit -> `@eavfw/core/kit` and core -> manifest. Every import is declared in `package.json`. Only tests and `testPage.tsx` import a test library      | `independence.test.ts`                                            |
| 7   | A kit draws props. It has no fetch, router, manifest type or words of its own                                                                                  | `independence.test.ts`, contract suite                            |
| 8   | The core has no `style` or `className` and draws only kit parts, plus the tab panel element                                                                    | `no-restricted-syntax`                                            |
| 9   | Each manifest convention is read in one tested function in `core/src/model`                                                                                    | Review                                                            |
| 10  | No `any`, `!`, `@ts-ignore`, unused code or default export, except in config files                                                                             | ESLint, `tsc`                                                     |
| 11  | Every kit part has fixtures                                                                                                                                    | `Record<KitPart, Fixture[]>`                                      |

- These rules are ESLint errors. CI runs `npm run lint:next` and `npm run typecheck`, and both fail
  the build.
- `no-restricted-syntax` replaces its list when it is set twice, so all selectors come from one
  shared array in `eslint.config.js`. `eslint.config.test.ts` has one bad sample for each rule.
- Entry files that start something (tests, the showcase's `main.tsx` and `pane.tsx`) may have
  statements at the top level.

Where the coding standards say otherwise, the new packages do this:

| Topic       | Rule                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------- |
| Functions   | Function declarations for components. Checked in review only                             |
| Files       | Named after what they hold. No folder for each component and no `.types.ts` files        |
| Tests       | Beside the source, not in `__tests__`                                                    |
| Composition | The core composes; kit parts take data and slots. No compound components in the contract |
| Names       | The words field, table, column and label are fine in a kit                               |
| Comments    | On contract members and the core's public functions, saying what the types cannot        |
| Memoising   | For context values and measured problems only                                            |

This amends two accepted ADRs for the new packages only. ADR-0002: CI also type-checks. ADR-0005:
tests sit beside the source.

## Consequences

### Positive

- Reviews can be about behaviour, because form is checked.
- A third kit needs only the contract, the fixtures and these rules.

### Negative

- Two standards live in the repository until the older packages are gone.

### Neutral

- `coding-standards.md` points here; its text stays valid for the older packages.
