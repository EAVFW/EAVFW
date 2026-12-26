---
name: eavfw-scaffold
description: Make a new EAVFW project from the published templates, with each option chosen by hand - the database (SQLite, PostgreSQL or SQL Server), the sign-in (Microsoft or a link in a mail), the UI (shadcn/ui or Fluent UI), the names, the schema and the extensions. Use when someone asks about dotnet new eavfw, its options, or a project without a frontend. To get a running app from a short description, use eavfw-init.
user_invocable: true
---

# Make an EAVFW project step by step

For an app that uses EAVFW. To work on the framework itself, use `/eavfw-scaffold-dev`.

You need .NET SDK 10, Node.js 20 with npm, Git, Docker, and the Aspire CLI 17: `dotnet tool install -g Aspire.Cli`. Docker runs Microsoft sign-in and the mail server on your machine, and PostgreSQL or SQL Server.

## 1. Install the templates

```bash
dotnet new install EAVFW.Templates
```

From a clone of the templates repository: `dotnet new install <clone>/templates/EAVFW <clone>/templates/EAVFW.NextJS`.

See which options you have with `dotnet new eavfw --help`. If `--signIn` is not among them, the templates are older than this text: update them with `dotnet new update`.

## 2. Make the app

In an empty folder:

```bash
dotnet new eavfw \
  --namespace Crm --appName Portal \
  --databaseName crm --dataSource sqlite \
  --allow-scripts yes
```

It makes the solution and the frontend, adds the extensions, makes the complete manifest with `npm run gm`, and commits.

| Option                                                          | Value                                                                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `--namespace`                                                   | Required. The first part of every project name, in PascalCase                                                             |
| `--appName`                                                     | Required. The web app becomes `apps/<Namespace>.<AppName>`                                                                |
| `--databaseName`                                                | Required. The names in Aspire begin with it: `crm-portal`                                                                 |
| `--dataSource`                                                  | `sqlite`, `postgresql` or `sqlserver`. Without it you get `sqlserver`, so always write it                                 |
| `--signIn`                                                      | `microsoft` when left out. `mail` gives a link in a mail instead                                                          |
| `--ui`                                                          | `shadcn` when left out, with a light and a dark theme. `fluent` is Fluent UI, for an app among those of Microsoft 365     |
| `--yourUserName`, `--yourUserEmail`                             | The developer, who is the first administrator and the first test user. `Dev Example` and `dev@example.test` when left out |
| `--schemaName`                                                  | The schema of the tables. `dbo` when left out                                                                             |
| `--allow-scripts yes`                                           | Lets the template restore packages, add the extensions and the frontend, and make a Git repository, without asking        |
| `--skipPortal`                                                  | No frontend. `npm run eavfw-nextjs` adds it later                                                                         |
| `--skipGitCommit`                                               | No Git repository and no commits                                                                                          |
| `--withSecurityModel`, `--withDocuments`, `--withConfiguration` | `true` when left out. Users, roles and sign-in, files, and settings. The other two need the first                         |
| `--skipExtensions`                                              | None of the three. The app has no users and no sign-in, and you make its tables yourself                                  |

`sqlite` is one file and suits a try-out and a small app. `postgresql` is version 18 in a container, and `sqlserver` is a container too. The AppHost brings the tables of all three up to date at every start.

### When something is missing

- **`apps/Crm.Portal/package.json` is not there:** `node scripts/setup.js finish` adds the frontend, makes the manifest and commits. The template for the frontend is `eavfw-nextjs`. `npm run eavfw-nextjs` calls it with the `--ui` and `--signIn` you chose for the app, and has to: the two must be the same.
- **An extension is not there:** `src/Crm.Models/Crm.Models.csproj` names those you have, such as `EAVFW.Extensions.SecurityModel`. Add one with `dotnet tool run eavfw-manifest install EAVFW.Extensions.SecurityModel`.
- **A build stops with "Please build again":** the complete manifest was missing. Run `npm run gm`.
- **Nothing is committed:** Git did not know your name. Set `user.name` and `user.email`, and commit. The tool that begins a new version of the manifest needs a committed one.

## 3. Start it

```bash
aspire start
aspire wait crm-portal --status up --timeout 600
```

The AppHost installs the npm packages, builds the frontend, makes the database with its tables and the test users, and starts Microsoft sign-in, the mail server and the app. The app is at `http://localhost:5100` and the dashboard at `http://localhost:15100`. `aspire start` prints a link that signs you in to the dashboard. `aspire stop` stops everything.

Sign in with **Sign in with Microsoft**, and pick `dev@example.test`. With `--signIn mail`, write the address and take the link from **Read mail here** in the dashboard. Check the result with `/validate-eavfw`.

The first start makes `package-lock.json`. Commit it.

## What you get

| Path                                  | What it is                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/Crm.Models/manifest.json`        | The model: entities, views, forms and apps. See `/eavfw-manifest`                         |
| `src/Crm.BusinessLogic`               | Your own C# code                                                                          |
| `apps/Crm.Portal`                     | The web app: ASP.NET Core in `Startup.cs`, and the UI on `@eavfw/core` and a kit in `src` |
| `apps/Crm.Portal/src/settings.ts`     | The name, the language and the ways to sign in                                            |
| `apps/Crm.Portal/src/extensions`      | Your own controls, commands and pages. See `/eavfw-own-ui`                                |
| `apps/Crm.AppHost`                    | Starts everything. The choice of database and the Microsoft tenant are in `AppHost.cs`    |
| `apps/Crm.AppHost/testusers.json`     | The people you can sign in as on this machine. See `/add-test-users`                      |
| `apps/Crm.AppHost/.data/sqlite-db.db` | The database, with SQLite. Made at the first start                                        |
| `tests/Crm.AppHost.Tests`             | A test that starts the app, signs in and saves a record                                   |
| `AGENTS.md`, `.claude/skills`         | What a coding agent needs to know about this app                                          |
| `Directory.Build.props`               | The version of the framework, in `EAVFrameworkVersion`                                    |
| `.config/dotnet-tools.json`           | The version of the manifest tool                                                          |

Take versions from the last two files. Do not write them from memory.

For an app on a server, `README.md` in the app names the settings for a real Microsoft tenant.

When something fails, use `/debug-eavfw`.
