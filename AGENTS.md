# EAVFW — Agent Instructions

## Project Identity

EAVFW (Entity-Attribute-Value Framework) is a full-stack framework for building model-driven business applications. This repository is the **core frontend monorepo** — TypeScript packages providing React components, form engine, manifest types, hooks, and utilities.

The framework follows a model-driven architecture: applications are defined by a JSON manifest that describes entities, attributes, forms, views, and business rules. The runtime interprets this manifest to generate the UI dynamically.

### Key Concepts

- **Manifest**: JSON document defining the application model (entities, forms, views)
- **Entity**: A data object (equivalent to a database table, but always called "entity")
- **Attribute**: A property of an entity (equivalent to a column, but always called "attribute")
- **View**: A visual representation of entity records (grid, list, etc.)
- **Form**: UI for creating/editing a single entity record
- **Control**: A form field component (text input, lookup, toggle, etc.)
- **App**: A named application definition in the manifest with areas and navigation

### Ecosystem Architecture

EAVFW is a full-stack framework. This repo is the frontend half. The ecosystem includes:

- **This repo** (`EAVFW/`) — Frontend packages: React components, form engine, manifest types, hooks, utilities
- **eavframework** (`external/eavframework/`) — The .NET backend/application host, for SQL Server, PostgreSQL and SQLite. Includes EF Core, OData, security model, Aspire hosting extensions, and source generators.
- **eavfw-templates** (`external/eavfw-templates/`) — `dotnet new` template system for scaffolding new EAVFW projects.

Both external repos are included as git submodules under `external/`.

### Manifest: Human-Authored vs Generated

- **`manifest.json`** (in `src/{Namespace}.Models/`) — Human-authored, minimal. Entity keys use display names. Does NOT have `logicalName`, `collectionSchemaName`, or other derived properties.
- **`manifest.g.json`** (generated at build time) — The complete manifest with all generated properties. This is what the runtime uses.

When investigating runtime behavior, always look at `manifest.g.json` (in `obj/` or `bin/` directories), not `manifest.json`.

### Architecture Layers (Where to Look for Bugs)

- **Client-side errors** (JavaScript/React) → `packages/` folder (framework) or project's `src/pages/` (app routes)
- **Backend/API errors** → `external/eavframework/src/` (.NET backend)
- **URL routing / static file serving** → `external/EAVFW.Extensions.Infrastructure/` (NextJSMiddleware)
- **Aspire orchestration** → `external/eavframework/aspire/` (hosting extensions)
- **Template issues** → `external/eavfw-templates/templates/` (scaffolding)

### URL Conventions

EAVFW URLs follow the pattern: `/apps/{appName}/areas/{area}/entities/{entityName}/...`

Entity names in URLs should be **lowercase** (matching `logicalName` from the generated manifest).

### Aspire Resource Names

The first part of most names is `--databaseName`, here `crm`:

| Resource                                | What it is                                                                |
| --------------------------------------- | ------------------------------------------------------------------------- |
| `sqlserver` and `sql-db`, with `dbgate` | SQL Server, its database, and a page where you look into it               |
| `postgres` and `postgres-db`            | PostgreSQL and its database, with `--dataSource postgresql`               |
| `sqlite-db`                             | The SQLite file, with `--dataSource sqlite`                               |
| `mail-server`                           | Mailpit. It catches the mails of the app                                  |
| `crm-model`                             | Makes the tables and the first administrator, and ends in `Finished`      |
| `crm-portal-npm-install`                | Gets the npm packages, and ends in `Finished`                             |
| `crm-portal-eav-build`                  | Builds the frontend, and ends in `Finished`. Skipped when nothing changed |
| `crm-portal`                            | The ASP.NET Core app with the built frontend                              |
| `crm-portal-next-dev`                   | The Next.js server with hot reload, with `.WithHotReload()`               |

The containers have health checks, so a test waits with `WaitForResourceHealthyAsync()` for them, not with `WaitForResourceAsync(..., Running)`.

### Debugging with Hot Reload

When Aspire is running with `.WithHotReload()`, the hot-reload dev server endpoint shows detailed Next.js error overlays with stack traces for client-side errors. Browser console errors (client-side JS) do NOT appear in Aspire dashboard logs.

## Skills

`.claude/skills` has instructions for the tasks that come up most. Claude Code finds them by itself; any other agent can read the `SKILL.md` of the one that fits. People copy these folders into their own projects, so a skill must make sense without the rest of this repository.

| Task                                                    | Skill                                                   |
| ------------------------------------------------------- | ------------------------------------------------------- |
| Make a new app on EAVFW                                 | `eavfw-init`, or `eavfw-scaffold` to choose each option |
| Add or change an entity, a view or a form               | `eavfw-manifest`                                        |
| Build a screen on `@eavfw/core`                         | `eavfw-own-ui`                                          |
| See whether an app is healthy, or why it does not start | `validate-eavfw`, `debug-eavfw`                         |
| Try a change of the framework in a new app              | `eavfw-scaffold-dev`                                    |

When you change an option of the templates, a hook that `packages/core/src/index.ts` exports, or `examples/own-ui`, look for its name in `.claude/skills` and correct the skill in the same commit.

## Aspire Operations

There is no AppHost in this repository. An app made from the template has one in `apps/{Namespace}.AppHost`, on Aspire 13.1 and .NET 10. Run these in the root of such an app, for example in `sandbox/{Namespace}`:

| To                           | Run                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------- |
| get the tools, after a clone | `dotnet tool restore`                                                         |
| make the complete manifest   | `npm run gm`, before the first build and after each change of `manifest.json` |
| start                        | `dotnet run --project apps/{Namespace}.AppHost --launch-profile http`         |
| test, with a browser         | `dotnet test tests/{Namespace}.AppHost.Tests`                                 |

- The start command keeps running. The app is at http://localhost:5100 and the dashboard at http://localhost:15100. The terminal writes a link that signs you in to the dashboard. The ports are in `Properties/launchSettings.json` of the two projects in `apps`.
- Docker must be running, for the mail server and for PostgreSQL and SQL Server.
- After a change in `AppHost.cs` or in C# code, stop the command and start it again. The Next.js server shows a change in the frontend at once.
- The database is kept when you stop. For SQLite it is a file in `.data` beside the AppHost.
- `.mcp.json` in the app starts `aspire mcp start`. It needs the Aspire CLI, and gives you the resources, their logs and traces. Read those before you change code.
- Look at the first resource that is not finished or running. The ones after it only wait for it.
- Do not install the Aspire workload. It is obsolete.

`docs/aspire-setup.md` describes what the hosting packages do, and https://aspire.dev is the documentation of Aspire.

## Frontend Development

### Package Architecture

```
manifest        <- Base types for the EAVFW manifest spec
  |
  +-- forms     <- Form state management
  +-- expressions <- Expression parser for manifest expressions
  +-- hooks     <- React hooks (useAsyncMemo, useChangeDetector, etc.)
  +-- utils     <- Utility functions (capitalize, deepDiff, mergeDeep, etc.)

apps            <- Model-driven app components (depends on all above)
  |
  +-- next      <- Next.js integration layer

codeeditor      <- Monaco editor wrapper (standalone)
query           <- Query API for RSC (standalone)
task-management <- Task UI components (standalone)
rich-text-editor <- Draft.js-based editor (standalone)

New UI (ADR-0006), beside apps until every app has moved:

core            <- Manifest, data, rules and words, without a look (depends on manifest)
  |
  +-- ui-fluent    <- Kit with the look apps have today
  +-- ui-shadcn    <- Kit with shadcn/ui
  +-- apps-adapter <- What is registered with apps, in the new UI

kit-contract, showcase, parity <- Tests and samples, never published
```

### Development Setup

```bash
npm install --force --ignore-scripts
npm run link
git submodule update --init --recursive
```

### No Build Step

Packages ship raw TypeScript source (`"main": "./src/index.ts"`). There is no transpilation or bundling. Consuming projects handle compilation.

### Coding Standards Summary

- **TypeScript**: `strict: true`, never use `any`, use `unknown` with type narrowing
- **Exports**: Named exports only, never `export default`
- **Files**: Maximum 400 lines per file
- **Components**: Plain arrow functions (not `React.FC`), destructured props
- **Naming**: PascalCase for components/types, camelCase for hooks/utils, `is`/`has` prefix for booleans
- **Testing**: Vitest for pure logic (see `docs/governance/coding-standards.md` for full details)

See `docs/governance/coding-standards.md` for the complete standards document. The new UI packages follow ADR-0007 instead where it differs, and `npm run lint:next` checks them.

## Anti-Patterns — DO NOT

1. **DO NOT** use `export default` — named exports only (see ADR-0003)
2. **DO NOT** use `any` — use `unknown`, generics, or specific types
3. **DO NOT** create files over 400 lines — split into focused modules
4. **DO NOT** add a build step — packages ship raw TypeScript (see ADR-0002)
5. **DO NOT** use `React.FC` — use plain arrow functions with typed props
6. **DO NOT** create new React contexts without checking existing ones first
7. **DO NOT** put business logic in React components — extract to hooks or pure functions
8. **DO NOT** use wrong vocabulary — say "entity" not "table", "attribute" not "field", "manifest" not "schema"
9. **DO NOT** import from internal paths of `@eavfw/*` packages — import from package root only
10. **DO NOT** leave empty catch blocks or use `@ts-ignore`

## Common Tasks

The recipes below are for `@eavfw/apps`. What an app adds to the new UI goes in one object, see `packages/core/README.md` and ADR-0012. A change to a kit needs a fixture in `packages/kit-contract`, and a change in behaviour a scenario in `packages/parity`.

### Adding a New Control

1. Create directory: `packages/apps/src/Components/Controls/{ControlName}/`
2. Create files: `{ControlName}.tsx`, `{ControlName}.types.ts`, `index.ts`
3. Register control in `ControlRegister`
4. Re-export from `packages/apps/src/Components/Controls/index.ts`
5. Add JSDoc with `@example` showing manifest configuration

### Adding a New View Type

1. Create directory: `packages/apps/src/Components/Views/{ViewName}/`
2. Same structure as controls
3. Register in `ViewRegister`
4. Re-export from views barrel file

### Adding Manifest Types

1. Add interface to `packages/manifest/src/{Domain}/`
2. Export from `packages/manifest/src/index.ts`
3. Add JSDoc with example manifest JSON snippet

### Adding Utility Functions

1. Add to `packages/utils/src/{functionName}.ts`
2. Export from `packages/utils/src/index.ts`
3. Add JSDoc with `@example`
4. Add Vitest test: `packages/utils/src/{functionName}.test.ts`

### Adding React Hooks

1. Framework hooks: `packages/hooks/src/use{HookName}.ts`
2. App-level hooks: `packages/apps/src/Hooks/use{HookName}.ts`
3. Export from package barrel file
4. Add JSDoc with usage example

### Modifying the Manifest Spec

1. Update types in `packages/manifest/src/`
2. Update spec document: `spec/1.0.0/spec.md`
3. Ensure backward compatibility (new fields should be optional)

## Verification After Large Changes

After completing a phase, epic, or any large body of work, verify in two stages. This is mandatory.

### Stage 1: Scaffold + Build

```bash
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunSmokeTest -- MSTest.TestTimeout=600000
```

Automatically cleans sandbox, scaffolds, installs npm dependencies, runs the Next.js build, and runs a Playwright smoke test. If this passes, scaffold + build is healthy.

**Debugging test failures:** If the scaffold test fails, the Next.js build error output is included in the assertion message. You can also reproduce the error directly by running `npm run build-app` in the scaffolded sandbox project (`sandbox/TestCRM/`). This gives you the full Next.js build output with the actual error (e.g., type errors, circular dependency issues) instead of an opaque test failure.

### Stage 2: Full E2E

```bash
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunFullE2E -- MSTest.TestTimeout=600000
```

Runs the full login flow Playwright test with Aspire (SQL Server, portal, etc.). This test works in the devcontainer environment when the code is correct.

**Debugging test failures:** If the full E2E test fails, run Aspire directly in the sandbox and use the MCP tools to inspect logs:

```bash
cd sandbox/TestCRM && dotnet run --project apps/TestCRM.AppHost --launch-profile http
```

Then use the Aspire MCP tools (`list_resources`, `list_console_logs`, `list_structured_logs`) to find the actual error — e.g., SQL Server not starting, npm build failure, Aspire config issue. You can also run `npm run build-app` in the sandbox to check for Next.js build errors directly. Once the issue is fixed and resources are healthy, run Playwright tests directly:

```bash
dotnet test tests/TestCRM.AppHost.Tests --filter FullLoginFlow --no-build -- MSTest.TestTimeout=600000
```

### Quick checks (always run first)

```bash
npm run format:check && npm run lint && npm run test
```

Screenshots + videos go to `sandbox/TestCRM/videos/` for human inspection.

## Glossary

Use these terms consistently across code, comments, docs, and commit messages.

| EAVFW Term       | DO NOT Use                     | Meaning                                             |
| ---------------- | ------------------------------ | --------------------------------------------------- |
| **Entity**       | table, model, resource         | A data object defined in the manifest               |
| **Attribute**    | field, column, property        | A property of an entity                             |
| **Manifest**     | schema, config, spec           | The JSON document defining the application model    |
| **View**         | grid, table, list              | A visual representation of entity records           |
| **Form**         | detail, editor, screen         | UI for creating/editing a single entity record      |
| **Control**      | widget, input, component       | A form field component (text, lookup, toggle, etc.) |
| **Ribbon**       | toolbar, commandbar, actionbar | The command/action bar above views and forms        |
| **Area**         | section, module, zone          | A navigation grouping in the app sidebar            |
| **App**          | application, portal            | A named application definition in the manifest      |
| **Logical Name** | slug, key, identifier          | Lowercase programmatic name (e.g., `security_role`) |
| **Display Name** | label, title                   | Human-readable name (e.g., `"Security Role"`)       |

## Release & Commit Conventions

Releases are automated via **semantic-release** with **conventional commits**:

- `feat: ...` — minor version bump
- `fix: ...` — patch version bump
- `BREAKING CHANGE:` in the body, with a type that is one of the above — major version bump. `feat!:` alone is not read, and gives no release at all

Each package gets a version of its own from the commits that touch its folder. The packages refer to each other with ranges such as `^1.5.0`, so set the version in `package.json` and the range in the same commit when a package needs something new from another. A new package needs a `release` script of its own and a `release-*` script in the root.

## Governance

- Architecture Decision Records: `docs/governance/adr/`
- Coding Standards: `docs/governance/coding-standards.md`
- Improvement Roadmap: `docs/governance/improvement-roadmap.md`
- AI Contribution Guide: `docs/governance/ai-contribution-guide.md`
