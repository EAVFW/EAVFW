# ADR-0008: The app passes its theme to the kit's root

## Status

Proposed

## Context

Apps register themes by name with `RegisterFeature`, and layouts look them up. The Fluent kit must
show the same theme after an update, but it may not import `@eavfw/apps`, and `UiKit` may not
contain a Fluent type (ADR-0006). Font, link colour, 13px text and the fixed frame come from CSS in
each app, not from the theme.

## Decision

Each kit exports a root component. Theme settings are props of that root, never part of `UiKit` or
the core.

```tsx
<FluentRoot theme={pageTheme} topBarTheme={navyTheme}>
  <EavProvider kit={fluentKit} preset={classicPreset} /* ... */ />
</FluentRoot>
```

**Fluent**

1. `FluentRoot` takes two v9 themes. `topBarTheme` covers the top bar and navigation and falls back
   to `theme`. The profile box uses the page theme.
2. The app passes the theme objects it already registers. An app with only a v8 theme converts it
   with `createV9Theme`, in the app.
3. `FluentRoot` also sets the font stack, 13px base text and the link colour, with the values the
   template's CSS has. It fills the window; `isContained` makes it fill its parent.
4. The kit uses theme tokens. Fixed sizes live in one file, `ui-fluent/src/metrics.ts`.
5. The kit draws the navigation itself, because `@fluentui/react-nav-preview` changes between
   preview versions.
6. The lowest supported version is `@fluentui/react-components` 9.54.

**shadcn**

1. `KitRoot` holds the CSS variables. An app overrides them in its own CSS under `.eavfw-shadcn`.
2. App-wide CSS, such as a rule for all links, must not change how this kit looks.
3. It does not take colours from the Fluent theme. The point of this kit is its own look.

| Rule                                                           | Checked by                                |
| -------------------------------------------------------------- | ----------------------------------------- |
| Kits import no Fluent v8, `react-nav-preview` or `@eavfw/apps` | `independence.test.ts`                    |
| No literal colours outside `metrics.ts` and `styles.css`       | `no-restricted-syntax`                    |
| Colours and positions stay as they are                         | Geometry test in `ui-fluent` (ADR-0009)   |
| Both kits in one document leave each other alone               | Coexistence test in the showcase          |
| 9.54 still works                                               | `tsc` against the version in the lockfile |

## Consequences

### Positive

- Updating means passing two objects that the app already has.
- Two themes can be shown side by side.

### Negative

- Each app changes a few lines where it wraps its pages.
- We maintain our own navigation markup.

### Neutral

- Older pages keep `RegisterFeature` until they are gone.
