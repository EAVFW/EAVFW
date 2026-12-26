---
name: eavfw-init
description: Make a new EAVFW app from a short description, start it and check that it runs. Use when someone wants a new app, a CRM, a case system or another business application on EAVFW, or wants to try EAVFW.
user_invocable: true
---

# Make a new EAVFW app

Go from a sentence such as "a small CRM" to an app that runs on this machine.

Inside the EAVFW repository itself, when its `CLAUDE.md` or `AGENTS.md` asks for dev mode, follow `/eavfw-scaffold-dev` instead. Everywhere else, go on here.

## 1. Choose the names

Take them from the description. Ask only about what you cannot tell, and say what you chose.

| Name          | How to choose                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Namespace`   | PascalCase without spaces: "small CRM" gives `Crm`                                                                                   |
| `App name`    | `Portal`                                                                                                                             |
| Database name | The namespace in small letters: `crm`                                                                                                |
| Database      | `sqlite`, `postgresql` or `sqlserver`. Use what the person names. Without a wish, take `sqlite`: it is one file, and needs no server |

Always write the database out in the command, since the default is SQL Server. The rest has good defaults: people sign in with Microsoft, the UI is drawn with shadcn/ui, and the developer is `Dev Example` with the address `dev@example.test`. Change them only when the person asks, see `/eavfw-scaffold`. Do not use an address from the Git settings: it is not needed, since nobody needs an account on this machine.

## 2. Check the tools

`dotnet --version` (10 or later), `node --version` (20 or later), `docker info`, `git --version` and `aspire --version` (17 or later). Docker must be running, with SQLite too: Microsoft sign-in and the mail server on this machine are containers. Say what is missing, and stop there. `dotnet tool install -g Aspire.Cli` installs the Aspire CLI, and `dotnet tool update -g Aspire.Cli` gives a newer one.

## 3. Make the app

```bash
dotnet new install EAVFW.Templates
mkdir my-crm && cd my-crm

dotnet new eavfw \
  --namespace Crm --appName Portal \
  --databaseName crm --dataSource sqlite \
  --allow-scripts yes
```

It also adds the frontend, makes the complete manifest and commits. Look for `apps/Crm.Portal/package.json` and run `git status --short`. If the file is not there, or the command stopped half-way, see "When something is missing" in `/eavfw-scaffold`.

## 4. Start it

```bash
aspire start
aspire wait crm-portal --status up --timeout 600
```

Run them in the root of the app. This is the only way to start it: do not start the web app or Next.js by themselves. `aspire start` goes on in the background, and prints a link to the dashboard. The first start installs the npm packages, builds the frontend and makes the database, so it takes several minutes. If the wait ends too early, see with `aspire describe` how far it is, and wait again. Do not start it a second time.

## 5. Check it, and hand it over

Use `/validate-eavfw`. If something fails, use `/debug-eavfw`.

Then tell the person:

- the link to the dashboard. Everything is there, and **Open the app** opens the app, at `http://localhost:5100`
- how to sign in: press **Sign in with Microsoft** and pick `dev@example.test`. There is no account and no password, because a Microsoft tenant runs on this machine with the test users in it
- that `alex@example.test` is an administrator too, and `sam@example.test` has no role. They can ask you for more people, for example "add a test user who is a sales manager". The skill `add-test-users` in the app says how
- `aspire stop` stops it, and `aspire start` starts it again with the same data
- that the entities they asked for come next. Offer to add them with `/eavfw-manifest`, and screens of their own with `/eavfw-own-ui`

From here on, read `AGENTS.md` in the new app. It has the commands and the names of this app.
