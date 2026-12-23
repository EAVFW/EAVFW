# ADR-0010: A small Vite app as component showcase

## Status

Proposed

## Context

We want to look at our components and compare them across kits. Packages ship raw TypeScript
(ADR-0002), we use React 18 and TypeScript 5.4, and the kits use two CSS systems.

|                                       | Storybook 10                             | Ladle 5              | Own Vite app                   |
| ------------------------------------- | ---------------------------------------- | -------------------- | ------------------------------ |
| Works with our versions               | Yes, but the next major needs newer ones | Brings a second Vite | Yes, uses Vitest's Vite 7      |
| Same fixture in two kits side by side | Custom decorator                         | Custom wrapper       | The basic layout               |
| Uses our fixtures                     | One story export for each                | The same             | Calls `render(kit, record)`    |
| Cost                                  | Largest dependency tree                  | Medium               | A few hundred lines of our own |

## Decision

Build `packages/showcase`, a private Vite app.

1. It lists the kit parts and their fixtures from `@eavfw/kit-contract` and has no examples of its
   own. A missing case is added as a fixture and is thereby also tested.
2. Each kit draws in its own iframe. That isolates CSS, pop-ups and the fixed frame, and gives each
   side a real width.
3. The page has a kit switcher (one kit or all side by side), a width choice and a theme choice. The
   choices are in the address, so a view can be shared as a link.
4. Below the fixture it shows the calls the kit made.
5. A kit is added in one line in `kits.ts`: name, kit, root.
6. Whole pages, composed by the core from an invented manifest, come after the first version.
7. If we ever need written documentation or editable props for people outside the team, we move to
   Storybook. The fixtures move unchanged.

| Rule                               | Checked by                                                       |
| ---------------------------------- | ---------------------------------------------------------------- |
| No examples outside `kit-contract` | Review                                                           |
| Invented data only                 | Review                                                           |
| Every kit draws every fixture      | The contract suite                                               |
| Kits do not disturb each other     | Coexistence test: both roots together, computed styles unchanged |

## Consequences

### Positive

- What we look at is exactly what we test.
- Little to learn and little to upgrade.

### Negative

- We build the list and the switcher ourselves, and there is no editor for props.

### Neutral

- It is not published to npm. It can be hosted as static files if wanted.
