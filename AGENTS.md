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

- **Client-side errors** (JavaScript/React) → `packages/core` for data, rules and saving, `packages/ui-shadcn` or `packages/ui-fluent` for how it looks, and `src` of the app for its own pages
- **Backend/API errors** → `external/eavframework/src/` (.NET backend)
- **URL routing / static file serving** → `external/EAVFW.Extensions.Infrastructure/` (NextJSMiddleware)
- **Aspire orchestration** → `external/eavframework/aspire/` (hosting extensions)
- **Template issues** → `external/eavfw-templates/templates/` (scaffolding)

### URL Conventions

An app from the template has these addresses. They are in its `src/address.ts` and `src/navigation.ts`:

| Address                    | What it is                                                       |
| -------------------------- | ---------------------------------------------------------------- |
| `/entities/<entity>/`      | A list. `?view=` chooses the view                                |
| `/entities/<entity>/new/`  | A new record                                                     |
| `/entities/<entity>/<id>/` | A record                                                         |
| `/dashboards/<name>/`      | A dashboard                                                      |
| `/account/login/`          | Sign-in                                                          |
| `/api/`, `/.auth/`         | The API and the sign-in of the server. `/health` says if it runs |

Entity names in URLs are **lowercase** (the `logicalName` in the generated manifest).

### Aspire Resource Names

The first part of most names is `--databaseName`, here `crm`:

| Resource                                | What it is                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `crm-portal`                            | The ASP.NET Core app with the built frontend                                               |
| `crm-portal-next-dev`                   | The Next.js server with hot reload                                                         |
| `crm-model`                             | Makes the tables, the first administrator and the test users, and ends in `Finished`       |
| `microsoft-tenant`                      | The Microsoft tenant on this machine, with the test users. Not there with `--signIn mail`  |
| `mail-server`                           | Mailpit. It catches the mails of the app                                                   |
| `sqlite-db`                             | The SQLite file, with `--dataSource sqlite`                                                |
| `postgres` and `postgres-db`            | PostgreSQL and its database, with `--dataSource postgresql`                                |
| `sqlserver` and `sql-db`, with `dbgate` | SQL Server, its database, and a page where you look into it, with `--dataSource sqlserver` |
| `crm-portal-npm-install`                | Gets the npm packages. Hidden when it is done                                              |
| `crm-portal-eav-build`                  | Builds the frontend. Skipped when nothing changed, and hidden when it is done              |

`crm-portal` is healthy when `/health` answers 200. That is what a test and `aspire wait crm-portal --status up` wait for.

### Debugging with Hot Reload

The link **Open the app with hot reload** in the dashboard goes to the Next.js dev server. It shows detailed error overlays with stack traces for client-side errors. Browser console errors (client-side JS) do NOT appear in Aspire dashboard logs.

## Skills

`.claude/skills` has instructions for the tasks that come up most. Claude Code finds them by itself; any other agent can read the `SKILL.md` of the one that fits. People copy these folders into their own projects, so a skill must make sense without the rest of this repository.

| Task                                                                                                                       | Skill                |
| -------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Work in an app: the model, versions, test users and roles, C#, screens, starting it, finding an error, a server, an update | `eavfw`              |
| Try a change of the framework in a new app                                                                                 | `eavfw-scaffold-dev` |

`eavfw` has a short `SKILL.md`, which says which file in `references` to read for a task. Every app gets a copy with `dotnet eavfw skill`, and the tool packs the folder from here. So write the names of the example app in it, `Crm` and `crm-portal`, and a full address for what is outside the folder. `prompts` has the texts to copy that the website shows: a page uses one by its file name, and `npm run check` in `website` checks that they fit.

When you change an option of the templates, a hook that `packages/core/src/index.ts` exports, or `examples/own-ui`, look for its name in `.claude/skills` and correct the skill in the same commit.

## Aspire Operations

There is no AppHost in this repository. An app made from the template has one in `apps/{Namespace}.AppHost`, on Aspire 17 and .NET 10. Run these in the root of such an app, for example in `sandbox/{Namespace}`. The names are those of an app with the database `crm`:

| To                                          | Run                                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| get the tools, after a clone                | `dotnet tool restore`                                                                    |
| make the complete manifest                  | `dotnet eavfw generate`, before the first build and after each change of `manifest.json` |
| start, in the background                    | `aspire start`                                                                           |
| wait until the app answers                  | `aspire wait crm-portal --status up --timeout 600`                                       |
| see what runs, and where                    | `aspire describe`, with `--include-hidden` for the steps that are done                   |
| read a log                                  | `aspire logs crm-model --tail 50`                                                        |
| build C# code again, and start only the app | `aspire resource crm-portal rebuild`                                                     |
| stop                                        | `aspire stop`                                                                            |
| test, with a browser                        | `aspire stop`, then `dotnet test tests/{Namespace}.AppHost.Tests`                        |

- `aspire start` is the only way to start an app. Do not start the web app or `next dev` by themselves.
- The app is at http://localhost:5100, the dashboard at http://localhost:15100 and the test users at http://localhost:15101. `aspire start` prints a link that signs you in to the dashboard. `README.md` in the app says where the ports are, for a second app beside it.
- You need the Aspire CLI 17 (`dotnet tool install -g Aspire.Cli`), and Docker must be running, with every database.
- Sign in with Microsoft as `dev@example.test`, without an account or a password. The people are in `apps/{Namespace}.AppHost/testusers.json`; `references/users-and-roles.md` in the skill `eavfw` says how to add more.
- After a change in `AppHost.cs`, `testusers.json` or the model, run `aspire stop` and `aspire start`. The Next.js server shows a change in the frontend at once.
- The database is kept when you stop. For SQLite it is a file in `.data` beside the AppHost.
- `.mcp.json` in the app starts `aspire agent mcp`, which gives you the resources, their logs and traces. Read those before you change code.
- Look at the first resource that is not finished or running. The ones after it only wait for it.
- Do not install the Aspire workload. It is obsolete.

`docs/aspire-setup.md` describes what the hosting packages do, and https://aspire.dev is the documentation of Aspire.

## Frontend Development

### Package Architecture

```
manifest         <- Types of the manifest, and the calls to the API
  |
  core           <- Manifest, data, rules and words, without a look (ADR-0006)
    |
    +-- ui-shadcn    <- Kit with shadcn/ui. The template chooses it
    +-- ui-fluent    <- Kit with Fluent UI v9
    +-- apps-adapter <- Runs controls and commands written for apps

kit-contract, showcase, parity <- Tests and samples, never published
eslint-plugin    <- Rules for the frontend of an app

Used by apps from earlier templates:

apps             <- Pages, controls, views and the ribbon
  +-- next, forms, expressions, hooks, utils

codeeditor, query, task-management, rich-text-editor <- Standalone
```

New work goes in `core` and the kits. In the packages for apps from earlier templates we correct errors. `docs/migrating.md` says how such an app moves.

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

What an app adds to the UI goes in one object, see `packages/core/README.md` and ADR-0012. The recipes here are for the packages.

### Adding a Control or a Command

1. Ask whether every app needs it. If not, it belongs in the app, under `extensions`
2. What it does goes in `packages/core`, without a look. What it looks like is a part of the kit, with its props in `packages/core/src/kit`
3. Draw it in `packages/ui-shadcn` and in `packages/ui-fluent`
4. Add a fixture in `packages/kit-contract`, which runs for both kits
5. Add a scenario in `packages/parity` for a change in behaviour, and a word in every language for each new text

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

1. A hook that reads the manifest, the data or the state of a form: `packages/core/src`, beside those it is like
2. Export it from `packages/core/src/index.ts`
3. Add JSDoc with usage example, and a test
4. Add it to `.claude/skills/eavfw/references/screens-hooks.md` when pages of an app will use it

### Modifying the Manifest Spec

1. Update types in `packages/manifest/src/`
2. Update spec document: `spec/1.0.0/spec.md`
3. Ensure backward compatibility (new fields should be optional)

## Verification After Large Changes

After completing a phase, epic, or any large body of work, verify in two stages. This is mandatory.

### Quick checks (always run first)

```bash
npm run format:check && npm run lint && npm run typecheck && npm run test
```

### Stage 1: Scaffold + Build

```bash
git submodule update --init --recursive
npm install --force --ignore-scripts
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunSmokeTest
```

It makes `sandbox/TestCRM` from nothing, with the templates, the framework and the npm packages of this checkout. Then it builds the solution and the frontend, and looks for the files a new app must have. Nothing is started, and it needs no Docker. The npm packages are packed as for npm, so it changes nothing for the rest of the machine.

**When it fails:** the message has the command and its last lines. Run the same command in `sandbox/TestCRM`, for example `npm run build-app`.

### Stage 2: Full E2E

```bash
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunFullE2E
```

It does stage 1 again, and then runs the test of the app itself. That starts everything with Aspire, signs in with Microsoft as a test user, saves a record and finds it again. The pictures are in `sandbox/TestCRM/screenshots`: look at them.

**When it fails:** start the app and read the logs. `references/errors.md` in the skill `eavfw` has the errors we know.

```bash
cd sandbox/TestCRM
aspire start
aspire describe
aspire logs testcrm-model
```

When it is corrected, run the test of the app alone:

```bash
aspire stop
dotnet test tests/TestCRM.AppHost.Tests
```

| Environment variable     | What it does                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `EAVFW_TEST_DATA_SOURCE` | `postgresql` or `sqlserver`, for another database than SQLite                                                                         |
| `EAVFW_TEST_PORT_SHIFT`  | A number that is added to every port of the app, when another app from the template runs on the machine. With `60` the app is at 5160 |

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

Every package of EAVFW started at version 6. Since then each gets its next version from the commits that touch its folder. The packages refer to each other with ranges such as `^6.1.0`, so set the version in `package.json` and the range in the same commit when a package needs something new from another. A new package needs a `release` script of its own and a `release-*` script in the root.

## Governance

- Architecture Decision Records: `docs/governance/adr/`
- Coding Standards: `docs/governance/coding-standards.md`
- Improvement Roadmap: `docs/governance/improvement-roadmap.md`
- AI Contribution Guide: `docs/governance/ai-contribution-guide.md`
