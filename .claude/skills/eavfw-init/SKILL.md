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

| Name          | How to choose                                                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Namespace`   | PascalCase without spaces: "small CRM" gives `Crm`                                                                                                  |
| `App name`    | `Portal`                                                                                                                                            |
| Database name | The namespace in small letters: `crm`                                                                                                               |
| Database      | `sqlite`, `postgresql` or `sqlserver`. Use what the person names. Without a wish, take `sqlite`: it is one file, and needs no server                |
| Administrator | The name and mail address the person gives you. Otherwise `Ada Example` and `admin@example.test`: the mail is caught on this machine and never sent |

Always write the database, the name and the address out in the command. Do not rely on the defaults of the template, and do not use an address from the Git settings without asking.

## 2. Check the tools

`dotnet --version` (10 or later), `node --version` (20 or later), `docker info`, and `git --version`. Docker is needed with SQLite too, for the mail server. Say what is missing, and stop there.

## 3. Make the app

Follow steps 1 to 4 of `/eavfw-scaffold`. In short:

```bash
dotnet new install EAVFW.Templates
mkdir my-crm && cd my-crm

dotnet new eavfw \
  --namespace Crm --appName Portal \
  --databaseName crm --dataSource sqlite \
  --yourUserName "Ada Example" --yourUserEmail admin@example.test \
  --allow-scripts yes

npm run gm
git status --short
```

Commit when the last command shows something. Newer templates have generated the manifest and committed already.

Look for `apps/Crm.Portal/package.json` before `npm run gm`. If it is not there, or the command stopped half-way, see "When the frontend is missing" in `/eavfw-scaffold`.

## 4. Start it

```bash
dotnet run --project apps/Crm.AppHost --launch-profile http
```

Run it in the background and keep its output in a file. It goes on until it is stopped. The first start installs the npm packages, builds the frontend and makes the database, so it takes several minutes. Wait, and do not start it a second time.

## 5. Check it, and hand it over

Use `/validate-eavfw`. If something fails, use `/debug-eavfw`.

Then tell the person:

- the address, `http://localhost:5100`, and the mail address to sign in with. There is no password: the sign-in link comes in a mail, which **Read mail here** at `mail-server` in the dashboard shows
- how to start and stop it
- that the entities they asked for come next. Offer to add them with `/eavfw-manifest`, and screens of their own with `/eavfw-own-ui`
