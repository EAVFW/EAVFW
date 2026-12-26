---
name: eavfw
description: Work on an app made with EAVFW, where one file, manifest.json, gives the tables, the API, the C# classes, the lists and the forms. Use it to add or change an entity, an attribute, a relation, a view, a form, a menu, a rule or a wizard; to begin a new version of the model and bring a database up to date; to add test users, roles and permissions; to write a plugin, a workflow or a test in C#; to build a control, a page, a board or a whole UI on @eavfw/core, or change the kit and the colours; to start the app, see if it runs, or find out why it does not build, start or sign in; and to put it on a server or update it. Also for short requests such as "add customers", "deals need a closing date", "make a page for our sellers" or "the app does not start", when the folder has src/*/manifest.json or packages from @eavfw.
compatibility: Needs .NET 10, Node.js 20, Docker and the Aspire CLI 17. The command dotnet eavfw comes with dotnet tool restore.
---

# EAVFW

An app on EAVFW is described in one file, `src/<Namespace>.Models/manifest.json`. The tables, the API, the C# classes, the lists and the forms are made from it. Most tasks are a change in that file, and no code. If there is no app yet, follow `https://docs.eavfw.com/start/quick-start.md`.

## Know the app

This skill is the same in every app, and uses the names of an example. Find those of yours first:

| Here | In your app | Where it is |
| --- | --- | --- |
| `Crm` | The namespace | The first part of the folders in `src` and `apps` |
| `apps/Crm.Portal` | The app: the server, and the UI in `src` | The other folder in `apps`, beside the AppHost |
| `crm-portal`, `crm-model` | What the AppHost calls the app and its model | `apps/<Namespace>.AppHost/AppHost.cs`, or `aspire describe` when it runs |
| `dev@example.test` | The developer, an administrator | The mail address in `WithEAVModel` in `AppHost.cs` |
| `http://localhost:5100` | The address of the app. A page of a list is `/entities/company/` | `aspire describe` |

Read `AGENTS.md` in the root of the app too. When it says something else than this skill, follow the app.

## The loop

1. **See the names that are there:** `dotnet eavfw show`, and `dotnet eavfw show Company` for one entity. If the command is missing, run `dotnet tool restore`. If the app does not have the tool at all, read [deploy-and-update.md](references/deploy-and-update.md#take-the-tool-eavfw).
2. **If the tables will change, begin a new version:** `dotnet eavfw new-version`. Tables change with a new entity, attribute, lookup or key, and with another type. Before the edit is best, and after it works too.
3. **Edit** `manifest.json`, or the code.
4. **Check and generate:** `dotnet eavfw generate`, after each edit of the manifest. Correct what it finds and run it again. **Never start the app after exit code 1:** the build would use the wrong model.
   For code in the UI, also run `npm run lint --prefix apps/Crm.Portal` and `npm run type-check --prefix apps/Crm.Portal`. For C#, `dotnet build`, and read the warnings that begin with `EAVFW`.
5. **Do what `next` says.** If that is to start the app:
   ```bash
   aspire stop
   aspire start
   aspire wait crm-portal --timeout 900
   aspire logs crm-model
   ```
   `aspire start` returns before the app is ready, so wait for it. `[EAVFW MIGRATION READY]` must be in the log of the model when the tables changed.
6. **Look at the result in the app.** A green dashboard does not show that a change works.
7. **Tell the user** what changed, in their words and not in the words of the manifest, where they see it, and what you could not try.

| Exit code of `dotnet eavfw` | What to do |
| --- | --- |
| 0 | Read `next`, and any warnings |
| 1 | Correct the findings and run it again. Do not start the app |
| 2 | The command was called wrong, or there is no model here. Change the call, or name the folder with `--model src/Crm.Models` |
| 3 | The tool itself failed. Stop, and show the user what is on stderr |

Add `--json` to get one JSON object: `summary`, `findings` with file, line and `fix`, `changes` in the tables, and `next`. `dotnet eavfw lint` checks without writing anything, and `dotnet eavfw lint --explain <rule>` tells more about a finding.

## Which document to read

Read the one for the task before you begin. They are short enough to read whole.

| The task | Read |
| --- | --- |
| Add an entity, an attribute, a choice, a relation, a key | [manifest.md](references/manifest.md), and copy from [manifest-patterns.md](references/manifest-patterns.md) |
| Change a list, a form, the menu, a dashboard, an icon | The same two |
| A rule, a warning, a wizard, another language, a message | The same two |
| Begin a new version, change a name or a type, make an attribute required, remove one, bring a database up to date | [versions-and-tables.md](references/versions-and-tables.md) |
| Test users, colleagues, roles, permissions, who sees what, sign-in | [users-and-roles.md](references/users-and-roles.md) |
| A plugin, a workflow, a job on a schedule, a test, the API, a setting of your own | [server-code.md](references/server-code.md) |
| A control, a command, a page, a board, a start page, a whole UI of your own | [screens.md](references/screens.md), and copy from [screens-pages.md](references/screens-pages.md). [screens-hooks.md](references/screens-hooks.md) has every hook |
| Colours, logo, dark theme, change the kit, replace a part, make a kit | [screens.md](references/screens.md#the-look) |
| Start the app, see if it is healthy, see a change in the app that runs | [start-and-check.md](references/start-and-check.md) |
| Something does not build, start, sign in or save | [errors.md](references/errors.md) |
| Put it on a server, the next release, go back, another database, update EAVFW, move to the new UI | [deploy-and-update.md](references/deploy-and-update.md) |

A task often needs two: a new attribute on a page of your own is `manifest.md` and then `screens.md`.

The folder [prompts](prompts/) has examples of what people ask for. Read it only when the user wants to know what they can ask. The documentation is at `https://docs.eavfw.com/`. Every page is there as text too, with `.md` for the last slash: `https://docs.eavfw.com/server/plugins.md`.

## Stop and ask

Ask, say what you will do and what goes away, and wait for a yes:

- before a record, a column with values or a database is lost
- before you commit, stash, or change files that somebody else has work in
- before you do anything to a database or a server that is not on this machine
- before you stop an app that somebody else is using
- when the request can mean two models, such as one company or several on a deal

Do the rest without asking.

## Traps

- **Do not edit what is made for you:** `src/Crm.Models/obj`, `src/Crm.Models/Generated`, and the files in `src/Crm.Models/manifests`. Commit those in `manifests` together with `manifest.json`.
- **A version runs once in each database.** A change in a version the database already has never arrives. `generate` says `version-in-use`.
- **Do not change a key or a display name before you have read [Change a name](references/versions-and-tables.md#change-a-name).** A new key is a new, empty column. A new display name alone makes the model look for a column that is not there.
- **Three names for one thing.** In the manifest you write keys: `Closing Date`. Filters, rules, hooks and the API use the logical name: `closingdate`. A lookup has `id` at the end: `companyid`. Take them from `dotnet eavfw show`, and do not guess.
- **A choice is a number** in filters and rules: `stage eq 1`, not `stage eq 'Won'`.
- **`roles` in the manifest hides, and does not protect.** What must hold is decided on the server, with permissions or a plugin.
- **Generate with `dotnet eavfw generate`,** which checks first. `npm run gm` does the same. The older tool, `eavfw-manifest`, is for databases on a server and for installing extensions.
- **Never put a real person, a password or a key in a file in Git.** Test users have addresses that end in `.test`.
