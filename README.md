# EAVFW

EAVFW makes a business application from a manifest: one JSON file that describes the entities, their
attributes, and the views and forms people use. The tables, the API and the user interface all come from
it. You write code only for what is special in your app.

The server is .NET, and the user interface is React. The database is SQL Server, PostgreSQL or SQLite.

This repository has the npm packages for the user interface, the specification of the manifest and the
documentation.

## Documentation

The documentation is in [`website/`](website/src/content/docs). Begin with the
[quick start](website/src/content/docs/start/quick-start.mdx), which makes a new app from a template and
starts it. To read it as a site on your own machine, you need Node.js 20:

```bash
npm ci --force --ignore-scripts      # in the root of this repository
cd website
npm ci
npm run demos                        # builds the apps that are shown in the pages
npm run dev
```

The last command writes the address. [`website/README.md`](website/README.md) says how to write a page.

## Packages

### The user interface

Take the core, and a kit if you do not want to draw everything yourself.

| Package                                                  | What it is for                                                                                                    | Version                                                                                                                 |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [`@eavfw/core`](packages/core/README.md)                 | Reads the manifest and does the work of an app: data, rules, saving, commands, wizards. It has no look of its own | [![npm](https://img.shields.io/npm/v/@eavfw/core?label=npm)](https://www.npmjs.com/package/@eavfw/core)                 |
| [`@eavfw/ui-fluent`](packages/ui-fluent)                 | A kit for the core, drawn with Fluent UI v9                                                                       | [![npm](https://img.shields.io/npm/v/@eavfw/ui-fluent?label=npm)](https://www.npmjs.com/package/@eavfw/ui-fluent)       |
| [`@eavfw/ui-shadcn`](packages/ui-shadcn)                 | A kit for the core, drawn with shadcn/ui                                                                          | [![npm](https://img.shields.io/npm/v/@eavfw/ui-shadcn?label=npm)](https://www.npmjs.com/package/@eavfw/ui-shadcn)       |
| [`@eavfw/manifest`](packages/manifest)                   | The types of the manifest and the calls to the API. Comes with the core                                           | [![npm](https://img.shields.io/npm/v/@eavfw/manifest?label=npm)](https://www.npmjs.com/package/@eavfw/manifest)         |
| [`@eavfw/apps-adapter`](packages/apps-adapter/README.md) | Runs controls and commands written for `@eavfw/apps` in the user interface above                                  | [![npm](https://img.shields.io/npm/v/@eavfw/apps-adapter?label=npm)](https://www.npmjs.com/package/@eavfw/apps-adapter) |

An app made from the template uses the core with the kit for shadcn/ui, or for Fluent UI if you choose that.

### The earlier user interface

Apps from earlier templates use these. [Move to the new UI](website/src/content/docs/update/to-the-new-ui.mdx)
shows how to put the new one beside it, and move one page at a time.

| Package                                                        | What it is for                           | Version                                                                                                                         |
| -------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [`@eavfw/apps`](packages/apps/README.md)                       | Pages, controls and the ribbon           | [![npm](https://img.shields.io/npm/v/@eavfw/apps?label=npm)](https://www.npmjs.com/package/@eavfw/apps)                         |
| [`@eavfw/next`](packages/nextjs)                               | Its layouts and pages for Next.js        | [![npm](https://img.shields.io/npm/v/@eavfw/next?label=npm)](https://www.npmjs.com/package/@eavfw/next)                         |
| [`@eavfw/forms`](packages/forms)                               | Its forms                                | [![npm](https://img.shields.io/npm/v/@eavfw/forms?label=npm)](https://www.npmjs.com/package/@eavfw/forms)                       |
| [`@eavfw/expressions`](packages/expressions)                   | Its expressions in the manifest          | [![npm](https://img.shields.io/npm/v/@eavfw/expressions?label=npm)](https://www.npmjs.com/package/@eavfw/expressions)           |
| [`@eavfw/hooks`](packages/hooks)                               | React hooks the others share             | [![npm](https://img.shields.io/npm/v/@eavfw/hooks?label=npm)](https://www.npmjs.com/package/@eavfw/hooks)                       |
| [`@eavfw/utils`](packages/utils)                               | Functions the others share               | [![npm](https://img.shields.io/npm/v/@eavfw/utils?label=npm)](https://www.npmjs.com/package/@eavfw/utils)                       |
| [`@eavfw/codeeditor`](packages/codeeditor/README.md)           | A control with the Monaco editor         | [![npm](https://img.shields.io/npm/v/@eavfw/codeeditor?label=npm)](https://www.npmjs.com/package/@eavfw/codeeditor)             |
| [`@eavfw/rich-text-editor`](packages/rich-text-editor)         | A control for formatted text             | [![npm](https://img.shields.io/npm/v/@eavfw/rich-text-editor?label=npm)](https://www.npmjs.com/package/@eavfw/rich-text-editor) |
| [`@eavfw/task-management`](packages/task-management/README.md) | Components for tasks                     | [![npm](https://img.shields.io/npm/v/@eavfw/task-management?label=npm)](https://www.npmjs.com/package/@eavfw/task-management)   |
| [`@eavfw/query`](packages/query/README.md)                     | Reads records in React Server Components | [![npm](https://img.shields.io/npm/v/@eavfw/query?label=npm)](https://www.npmjs.com/package/@eavfw/query)                       |

The packages are TypeScript without a build step, so the app that uses them compiles them.

## The rest of EAVFW

| Repository                                                                                      | What it is for                                                                          |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [EAVFramework](https://github.com/EAVFW/EAVFramework)                                           | The server, and the packages that start an app with Aspire                              |
| [EAVFW.Templates](https://github.com/EAVFW/EAVFW.Templates)                                     | The templates for `dotnet new`                                                          |
| [ManifestEnricherTool](https://github.com/EAVFW/EAVFW.Extensions.Manifest.ManifestEnricherTool) | The tools: `eavfw` for work in an app, and `eavfw-manifest` for databases and pipelines |

## Work on the packages

```bash
npm install --force --ignore-scripts
npx playwright install chromium      # the first time, for the tests in a browser
npm run typecheck
npm run test
```

- [`AGENTS.md`](AGENTS.md): the rules for code here, for people and coding agents
- [`docs/architecture.md`](docs/architecture.md): the packages and how they connect
- [`spec/`](spec/1.0.0/spec.md): the specification of the manifest
- [`examples/`](examples): an app in two looks, and a page with a look of its own

To try a change in an app before it is published, link the packages:

```bash
npm run link                         # here
npm link @eavfw/core @eavfw/ui-fluent @eavfw/manifest   # in the app, with the packages it uses
```

Or let a test make a new app with the packages, the templates and the framework of this checkout, in
`sandbox/TestCRM`:

```bash
git submodule update --init --recursive
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunSmokeTest
cd sandbox/TestCRM && aspire start
```

[`docs/development-workflow.md`](docs/development-workflow.md) says more.
