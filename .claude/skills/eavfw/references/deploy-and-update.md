# On a server, and updating

Put the app on a server, bring out the next release, go back, move to another database, and take a newer EAVFW.

**Do nothing on a server, and nothing to a database that is not on this machine, before the user has said yes to that step.** Write the plan, build and try here, and let them decide. Never publish an image or a package on your own.

The whole files are in the documentation. Read the page, and copy from there:

| Task | Page |
| --- | --- |
| Container, proxy, settings, mail | `https://docs.eavfw.com/server/on-a-server.md` |
| Microsoft sign-in with the real tenant | `https://docs.eavfw.com/server/sign-in.md` |
| A newer version of EAVFW | `https://docs.eavfw.com/update/to-the-new-version.md` |
| From `@eavfw/apps` to the new UI | `https://docs.eavfw.com/update/to-the-new-ui.md` |
| Another database, with the records | `https://docs.eavfw.com/update/to-another-database.md` |

## Build it

From a clean clone, in this order. The frontend is made from the complete manifest, and `dotnet publish` does not build it:

```bash
dotnet tool restore
npm ci --force
dotnet eavfw generate
npm run build-app
dotnet publish apps/Crm.Portal -c Release -o out
```

The server needs the ASP.NET Core 10 runtime, a database and a proxy with HTTPS. It does not need Aspire or Node.js. Start `dotnet Crm.Portal.dll` **in** the folder `out`, since the app reads the manifest from the folder it is started in.

In a pipeline, check the model for the reviewer with `dotnet tool run eavfw-manifest lint src/Crm.Models --strict --format github`.

## Containers

The page about servers has a `Dockerfile` with two images, `compose.yaml` and `scripts/update-database.sh`: `app`, and `database-update`, which brings the database up to date and ends. The app starts after it.

1. Copy them, and change `Crm` and `crm` to your names. Take `npm ci` only when `package-lock.json` is committed.
2. `docker compose build`.
3. Try them here with made-up values and a new database, on a port that is free: the log of `database-update` must end well, and `/.well-known/live` must answer `Healthy`. An app on a server does not start without the three settings for Microsoft sign-in, and nobody can sign in with made-up ones. Say that this part is not tried.
4. Stop and remove only the containers and volumes you made.

`.env` with the values is in `.gitignore`, never in Git. The app needs:

| Setting | What it is |
| --- | --- |
| `ConnectionStrings__ApplicationDb` | The database |
| `AllowedHosts` | The name people use. Other names get 400 |
| `EAVEasyAuth__MicrosoftEntraId__TenantId`, `__ClientId`, `__ClientSecret` | Microsoft sign-in |
| `ForwardedHeaders__KnownProxies__0` | The address of the proxy, when others can reach the app too |
| `Smtp__Host`, `Smtp__Port`, `Smtp__EnableSsl`, `Smtp__Username`, `Smtp__Password`, `SENDGRID_REPLY_ADDRESS` | Mail, when the app sends any |

**Behind a proxy,** the proxy sends `X-Forwarded-For`, `X-Forwarded-Proto` and the host name people wrote. Caddy does. To check: a link in a mail and the redirect to Microsoft must have the public address with `https`.

Keep between versions: the database, and the folder `/home/app/.aspnet/DataProtection-Keys`. Without the keys everybody must sign in again.

## The next release

Write the plan with the names of this app, in this order:

1. **What changes in the tables.** `dotnet eavfw lint --since <the commit on the server>`, and [the table of changes](versions-and-tables.md#does-it-need-a-new-version). Point out what can stop it: an attribute that is now required with empty records, a new unique key, another type.
2. **A backup**, and that somebody has tried to restore one.
3. **The new images**, with a new number. Keep the old ones.
4. **The database first**, then the app.
5. **How we see that it works:** `/.well-known/ready` is `Healthy`, the newest row in `__MigrationsHistory` is the version of the manifest, somebody signs in, opens a record and saves it.
6. **How we go back.**

### Go back

Start the old image again: `docker compose up -d --no-build` with the old number. The database keeps its new tables and columns, and nothing that people saved is lost. That works when the release only added entities and attributes that are not required.

If it changed a type or put a demand on a column, the backup must be restored, and **what was saved since is gone**. Say that in the plan, so that the user can choose.

## Another database

Ask what decides it: how many save at the same time, one server or several, what they have already, and who runs it. SQLite fits one server with few people saving. PostgreSQL fits most others. Stay on SQL Server when the app is there and runs well.

To change it: the package `EAVFramework.Sqlite` or `EAVFramework.PostgreSql`, which SQL Server does not need, its companion for the AppHost, `EAVFramework.Extensions.Aspire.Hosting.Sqlite` or `.PostgreSql`, the line for the context in `Startup.g.cs`, the line `WithSqliteDB`, `WithPostgreSqlDB` or `WithSqlServerDB` in `AppHost.cs`, and `--data-source` in the scripts of `package.json`. Follow the page. The quickest way to see every place is to make a new app beside yours with `dotnet new eavfw --dataSource postgresql` and compare.

The tables come by themselves in an empty database. **The records do not.** Work on a copy, count the records in each table before and after, and leave the old database as it is.

## Update EAVFW

1. Read the page. It has the versions to go to, and what is different after.
2. Find what you have: `EAVFrameworkVersion` in `Directory.Build.props`, `.config/dotnet-tools.json`, `@eavfw/*` in `package.json`, `TargetFramework`.
3. Use a copy of the database. **Do not change the manifest while you update,** so that a difference comes from the update.
4. One step at a time: the framework, the tool, the frontend. After each, build, start, sign in, open a list, save a record. Stop when something is not as the page says.
5. Raise all packages from `@eavfw` together, with `@latest` and `--force`. Keep `package-lock.json`.
6. Compare the complete manifest from before and after, and the columns and the number of records.

Afterwards run `dotnet eavfw skill`, so that this skill fits the version. It writes `.claude/skills/eavfw` and `.agents/skills/eavfw`, and stops if a file there has a change that is not committed. `dotnet eavfw skill --check` only says if they are up to date.

### Take the tool eavfw

For an app that has only `eavfw-manifest`. The machine needs .NET 10, and the app can stay on the one it has:

```bash
dotnet tool install eavfw
dotnet eavfw generate
dotnet eavfw skill
```

- In `package.json`, let `"gm"` run `dotnet eavfw generate`.
- The complete manifest must be the same as before. Keep a copy and compare.
- `generate` also checks. Show the user what it finds before you correct anything in an app that is in use. A warning does not stop it.
- Delete the folders of skills that `eavfw` has taken the place of: `add-entity`, `add-test-users`, `look-at-the-app`, `eavfw-manifest`, `eavfw-own-ui`, `validate-eavfw` and `debug-eavfw`. Keep those the user wrote.
- `eavfw-manifest` stays for `sql`, `sql apply`, `install` and pipelines.

The checks of the UI come with `npm install --save-dev eslint @eavfw/eslint-plugin` in the folder of the app, and an `eslint.config.mjs`:

```js
import eavfw from '@eavfw/eslint-plugin'

export default [...eavfw.configs.recommended]
```

### Move to the new UI

An app with `@eavfw/apps` can have the new UI beside it on an address of its own. Your manifest and server stay as they are. Follow the page, in this order: raise all packages, put the new page at `/new`, bring your own controls along with `adaptRegistrations` or write them again, find what is missing with `findGaps`, and only then switch. Leave the old addresses working. **Begin with the Fluent kit and `classicPreset`,** which is closest to what the users know.

List the controls first: `git grep -nE "Registere?(Control|Feature|View|RibbonButton|WorkflowRibbonButton)" -- apps src`. Ask which are still used before you write any of them again.
