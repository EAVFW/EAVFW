# ADR-0009: One contract test suite for every kit

## Status

Proposed

## Context

ADR-0005 left component tests to the work on several UI libraries. That work is here. Kits must do
the same things, and types cannot show that Escape closes a dialog or that no command disappears
when space runs out. Overflow, sticky headers and focus need a real layout, which jsdom lacks.

## Decision

A private package, `packages/kit-contract`, holds fixtures, one test suite and a kit in plain HTML.

1. **Fixtures** are keyed by part, `Record<KitPart, Fixture[]>`, and draw with the kit they are
   given. They import React and the core, never a kit or a test library. The table's fixture keeps
   its selection with the core's own rules. The showcase uses the same objects (ADR-0010).
2. **The suite** is one function, `describeKit({ kit, Root, narrowTable })`, that each kit calls
   from `contract.browser.test.tsx`. For each part it checks that every fixture renders without
   console errors; roles, names and states; callbacks by mouse and keyboard; that no word appears
   that is not in the fixture; and that axe finds no serious fault. Every expectation has a message
   of its own and gives up after two seconds, before the test does. Only a click has the test's own
   limit. `narrowTable` says what a table does without room for its columns: `'scrolls'`, or
   `{ dropsBelow }` with a column's narrowest width. The suite then demands every column, or exactly
   those that fit.
3. **The plain HTML kit** draws the contract with ordinary elements and no design. The core's
   component tests use it. Kits that are wrong on purpose are made from it, to prove that the suite
   catches them, each with the message for its fault.
4. **It runs in a browser**: Vitest browser mode with Playwright's Chromium, for files named
   `*.browser.test.tsx`. All other tests stay in Node.
5. **Queries use roles and names.** The only other hook is `data-region`, which the contract
   defines. No class names.
6. **Fluent geometry** has its own test in `ui-fluent`: a full page at 1280x800, positions within
   4 px, computed colours exact with the reference theme.
7. **No screenshots are compared in CI.** They break on fonts and tell us little. A person looks at
   the showcase.
8. **Whole journeys** against a real server stay in `examples/ui-kits/journey.mjs`.

Playwright uses its own Chromium. Set `EAVFW_CHROMIUM` to the path of another one to use that
instead.

| Rule                      | Checked by                                                         |
| ------------------------- | ------------------------------------------------------------------ |
| Every part has a fixture  | `tsc`                                                              |
| Every kit runs the suite  | `independence.test.ts` looks for the call in every `packages/ui-*` |
| A kit may not skip a case | The suite has no skip option                                       |
| CI runs both projects     | `npm test`                                                         |

## Consequences

### Positive

- A machine can say that a kit is not good enough.
- A new kit starts with a full list of what it must do.

### Negative

- CI downloads a browser and takes longer.
- A change to the contract means a fixture, a test and three kits, counting the HTML one.

### Neutral

- Tests of older packages are not affected.
