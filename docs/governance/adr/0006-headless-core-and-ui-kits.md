# ADR-0006: Headless core with replaceable UI kits

## Status

Proposed

## Context

In `@eavfw/apps`, lists, forms, saving and lookups are built together with Fluent UI. Another look
needs the same logic without it. RJSF does not give us that: this repo uses 5.x, and its shadcn theme
needs 6.x.

## Decision

- `@eavfw/core` turns the manifest into models for navigation, lists and forms, and owns loading,
  dirty tracking, required checks, saving and errors. It imports only React, SWR and
  `@eavfw/manifest`.
- A UI kit implements the `UiKit` interface in `packages/core/src/kit.ts` and contains appearance
  only. It imports nothing from the core except `@eavfw/core/kit`: the contract, and the behaviour of
  tables, toolbars, links and fields that every kit shares.
- `@eavfw/ui-fluent` (v9 only) is the first kit and keeps the look existing apps have.
  `@eavfw/ui-shadcn` is the second. shadcn/ui was chosen because its components are source code we
  own, on top of Radix, which handles focus and keyboard.
- Kits receive finished texts, values and errors. They never read the manifest or fetch data.
- What the core cannot draw yet is found in one place, `model/gaps.ts`, and shown on the page as a
  warning, never dropped silently. An app may switch when its list of gaps is empty or accepted, and
  the commands, controls, views and hooks it registers in code have been gone through.
- `@eavfw/apps` is unchanged. Existing apps move page by page.
- `packages/core/src/independence.test.ts` enforces the boundaries.

## Consequences

### Positive

- A new look is one package of components, and fixes in the core reach every look.
- The core can be tested without a browser.

### Negative

- Two form engines exist until apps have moved off `@eavfw/apps`.
- Custom controls registered for `@eavfw/apps` need a small adapter or a rewrite.

### Neutral

- The API address and request setup still come from `@eavfw/manifest`, configured by `EAVApp`.
- The new packages have no release script yet, so nothing is published. `kit-contract` and
  `showcase` are private and never will be.
- Not covered yet: expressions, polymorphic lookups, files, inline editing in grids, dashboards,
  custom ribbon commands, workflows, wizards and business rules.
- ADR-0007 to ADR-0011 give the rules for components, themes, tests, showcase and presets.
