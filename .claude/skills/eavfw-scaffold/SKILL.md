---
name: eavfw-scaffold
description: Make a new EAVFW project from the published templates, with each option chosen by hand - the database (SQLite, PostgreSQL or SQL Server), the names, the schema and the extensions. Use when someone asks about dotnet new eavfw, its options, or a project without a frontend. To get a running app from a short description, use eavfw-init.
user_invocable: true
---

# Make an EAVFW project step by step

For an app that uses EAVFW. To work on the framework itself, use `/eavfw-scaffold-dev`.

You need .NET SDK 10, Node.js 20 with npm, Git, and Docker for the mail server and for PostgreSQL or SQL Server.

## 1. Install the templates

```bash
dotnet new install EAVFW.Templates
```

From a clone of the templates repository: `dotnet new install <clone>/templates/EAVFW <clone>/templates/EAVFW.NextJS`.

See which options you have with `dotnet new eavfw --help`. If `--dataSource` is not among them, the templates are older than this text: update them, or tell the person that this version makes a project for SQL Server only.

## 2. Make the solution and the frontend

In an empty folder:

```bash
dotnet new eavfw \
  --namespace Crm --appName Portal \
  --databaseName crm --dataSource sqlite \
  --yourUserName "Ada Example" --yourUserEmail admin@example.test \
  --allow-scripts yes
```

| Option                                                          | Value                                                                                                                       |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `--namespace`                                                   | Required. The first part of every project name, in PascalCase                                                               |
| `--appName`                                                     | Required. The web app becomes `apps/<Namespace>.<AppName>`                                                                  |
| `--databaseName`                                                | Required. Used by SQL Server                                                                                                |
| `--dataSource`                                                  | `sqlite`, `postgresql` or `sqlserver`. Without it you get `sqlserver`, so always write it                                   |
| `--yourUserName`, `--yourUserEmail`                             | The first administrator, who signs in with that address. Always write both                                                  |
| `--schemaName`                                                  | The schema of the tables. `dbo` when left out                                                                               |
| `--allow-scripts yes`                                           | Lets the template restore packages, add the extensions and make a Git repository                                            |
| `--skipPortal`                                                  | No frontend                                                                                                                 |
| `--skipGitCommit`                                               | No Git repository and no commits                                                                                            |
| `--withSecurityModel`, `--withDocuments`, `--withConfiguration` | `true` when left out. Users and roles, files, and settings. Without the first nobody can sign in, and the other two need it |

`sqlite` is one file and suits a try-out and a small app. `postgresql` is version 18 in a container. `sqlserver` is a container too, and its tables are only made by themselves in an empty database.

### When the frontend is missing

Look for `apps/Crm.Portal/package.json`. Some versions of the template do not add the frontend on every system, or stop with an error while they try. Then add it, in the same folder:

```bash
dotnet new eavfw-nextjs --namespace Crm --appName Portal --skipCertGen --skipGitCommit
```

If the first command stopped before it was done, see also that `src/Crm.Models/Crm.Models.csproj` names the extensions you asked for, such as `EAVFW.Extensions.SecurityModel`. Add one that is missing with `dotnet tool run eavfw-manifest install EAVFW.Extensions.SecurityModel`.

## 3. Generate the complete manifest

```bash
npm run gm
```

The C# classes and the frontend are made from `src/Crm.Models/obj/manifest.g.json`. Newer templates have done it already, and it does no harm to do it again. Without it the first build stops with "Please build again" and the second one works.

## 4. Commit

```bash
git add . && git commit -m "New app"
```

With nothing to commit, the template has done it. The tool that begins a new version of the manifest needs a clean, committed one.

## 5. Start it

```bash
dotnet run --project apps/Crm.AppHost --launch-profile http
```

The AppHost installs the npm packages, builds the frontend, makes the database with its tables and the administrator, and starts the mail server and the app. The app is at `http://localhost:5100` and the dashboard at `http://localhost:15100`; the terminal has the link that signs you in to the dashboard. Check the result with `/validate-eavfw`.

## What you get

| Path                                  | What it is                                                        |
| ------------------------------------- | ----------------------------------------------------------------- |
| `src/Crm.Models/manifest.json`        | The model: entities, views, forms and apps. See `/eavfw-manifest` |
| `src/Crm.BusinessLogic`               | Your own C# code                                                  |
| `apps/Crm.Portal`                     | The web app: ASP.NET Core, and Next.js in `src`                   |
| `apps/Crm.AppHost`                    | Starts everything. The choice of database is in `AppHost.cs`      |
| `apps/Crm.AppHost/.data/sqlite-db.db` | The database, with SQLite. Made at the first start                |
| `tests/Crm.AppHost.Tests`             | A test that starts the app and signs in                           |
| `Directory.Build.props`               | The version of the framework, in `EAVFrameworkVersion`            |
| `.config/dotnet-tools.json`           | The version of the manifest tool                                  |

Take versions from the last two files. Do not write them from memory.

When something fails, use `/debug-eavfw`.
