# When something does not work

Find the first error, tell the user the cause, and then correct it. When they asked only for the cause, change nothing.

## Find the first error

1. **Does the model hold?** `dotnet eavfw lint`. Exit code 1 is a mistake in the manifest, with the file, the line and what to write.
2. **Which part failed?** `aspire describe --include-hidden`. Take the first that is neither `Running`, `Healthy` nor `Finished`. Those after it only wait for it. [The parts](start-and-check.md#the-parts) are in the order they start.
3. **What does it say?** The first error counts, and not the last:
   ```bash
   aspire logs crm-model
   aspire logs crm-portal-eav-build --include-hidden --tail 80
   aspire logs crm-portal --tail 80
   ```
4. **All parts are good, and a page or a save fails?** Do it again yourself, and look at the same moment: `aspire otel logs crm-portal` and `aspire otel traces crm-portal` have the request. An error in the browser is only in its console. The address of `crm-portal-next-dev` shows it with its place in the code.
5. **It worked before?** `git status`, `git log -5` and `git diff` say what is different.

## From `dotnet eavfw`

| What you see | What to do |
| --- | --- |
| The command is not found | `dotnet tool restore`. If it is not in `.config/dotnet-tools.json`, see [Take the tool](deploy-and-update.md#take-the-tool-eavfw) |
| Exit code 2 | You are not in the root of the app, or there are several models. Use `--model src/Crm.Models` |
| Exit code 3 | The tool failed. Show the user the text, and stop |
| `version-in-use` | The database has this version already: `dotnet eavfw new-version`. Your edits stay |
| Another finding | Do what `fix` says. `dotnet eavfw lint --explain <rule>` tells more. Do not turn a rule off to get on |

## The app does not start

- **Docker is not running.** Microsoft sign-in and the mail server need it with every database. `docker info` must work.
- **The Aspire CLI is too old.** `aspire --version` must be 17 or later: `dotnet tool update -g Aspire.Cli`.
- **It asks which AppHost.** Run it in the root of the app, where `aspire.config.json` is.
- **"The file with test users … is not right".** The message says what is wrong in `testusers.json`. See [users-and-roles.md](users-and-roles.md#add-a-test-user).
- **`Address already in use`, or a part that never gets healthy.** Another app has the port. The ports are 5100, 15100 and 15101, and three more in `launchSettings.json` of the AppHost. Ask the user whether to stop the other app or to change the ports.
- **HTTPS, or `ASPIRE_ALLOW_UNSECURED_TRANSPORT`.** The profile `http` in `launchSettings.json` of the AppHost must have `"ASPIRE_ALLOW_UNSECURED_TRANSPORT": "true"`.
- **`credsStore` or `docker-credential-…`.** The configuration of Docker names a helper that is not here, as in a devcontainer with the file of the host. Ask before you remove `credsStore` from `~/.docker/config.json`.

## It does not build

- **`manifest.g.json` is not found, or "Please build again".** The complete manifest is not in Git. `dotnet tool restore`, `dotnet eavfw generate`, and build again.
- **A class or an enum is missing in C#.** The classes come from the manifest: `dotnet eavfw generate`, then build. The name follows the schema name.
- **`crm-portal-npm-install` or `crm-portal-eav-build` fails.** The lines with `[BUILD ERROR]` say why. Run it by hand, which is quicker to repeat: `npm install --force` and `npm run build-app`.
  - `ERESOLVE`: install with `--force`, never with `--legacy-peer-deps`.
  - `Killed` or "heap out of memory": the machine has too little memory left.

### A new app that is not complete

- **`apps/Crm.Portal/package.json` is not there:** the template stopped half-way. `node scripts/setup.js finish` adds the frontend, makes the manifest and commits. An app made with `--skipPortal` gets its frontend with `npm run eavfw-nextjs`.
- **An extension is not there:** `src/Crm.Models/Crm.Models.csproj` names those the app has. Add one with `dotnet tool run eavfw-manifest install EAVFW.Extensions.SecurityModel`, and generate.
- **Nothing is committed:** Git did not know who you are. Ask the user to set `user.name` and `user.email`, and to say yes to a commit.

## The tables

`crm-model` waits for the database, so read the log of `postgres` or `sqlserver` first. SQL Server needs about 2 GB of memory.

| What you see | Why, and what to do |
| --- | --- |
| A new entity or attribute has no table or column | The version was in the database already, or the app was not started again. See [versions-and-tables.md](versions-and-tables.md#begin-a-new-version) |
| `duplicate column name`, or a column that exists already | A key was changed with the old `schemaName` kept. Take the old key back |
| "no such column", "Invalid column name" or "column … does not exist" when a list opens | A display name was changed without writing `schemaName` out. See [Change a name](versions-and-tables.md#change-a-name) |
| `NOT NULL constraint failed`, or a column that contains null values | An attribute is required from this version, and records are empty. Fill them in, and start again |
| "this data source does not convert its values" | The type cannot be changed in place. Add a new attribute |
| "Many to Many navigation properties must be collections" | An attribute has the same name as the list of records that point at the entity. `dotnet eavfw generate` finds it, as `attribute-named-as-record-list`. Give one another name |
| `duplicate key` when a key is made | Two records have the same value. See [A key on a table with records](versions-and-tables.md#a-key-on-a-table-with-records) |

After a correction: `aspire stop`, `aspire start`. **Never delete a database to get on.** Ask first.

## Sign-in

| What people see | Why, and what to do |
| --- | --- |
| **Sign in with Microsoft** opens nothing | `microsoft-tenant` does not run. Read its log |
| Somebody is not in the list | `testusers.json` is read at the start: `aspire stop`, `aspire start` |
| "There is no user with this address" | Microsoft knows the person, and the app does not. Look for `[EAVFW TEST USERS READY]` in the log of `crm-model`, and for an error before it. For a real person, add the user in the app |
| Signed in, but "There are no pages here for you yet", or no records | The person has no role, or the role has no permissions. The log of `crm-model` names the roles that were made. See [Give a role permissions](users-and-roles.md#give-a-role-permissions) |
| Back at the sign-in page every time | The browser did not keep the cookie. Use Chrome, Edge or Firefox on `http://localhost`, and not the number of the machine |
| No mail with a link | It is under **Read mail here** in the dashboard. No mail leaves this machine |
| On a server: the redirect address does not match | The address in Entra must be the one people see, with `https`. Behind a proxy, the proxy must pass on the name and `X-Forwarded-Proto` |
| On a server: the app stops with "sign-in with Microsoft is not set up" | A setting is missing. The message names it |

## Saving and lists

| What you see | Why, and what to do |
| --- | --- |
| 401 with `NO_CREATE_PERMISSION` or another code | The role does not have the permission |
| 409 with `errors` | A plugin or the database refused. `Error` says why. That is right when the rule is right |
| 400 on a list | The filter. It takes logical names, and the number of a choice: `stage eq 1` |
| The list is empty for one person | The role has `…Read` and not `…ReadGlobal`, or the filter of the view leaves everything out |
| A field or a button is not there | `roles`, `visible`, a form that does not name the attribute, or an extension with another name. For the last, see [screens.md](screens.md#names-that-nobody-draws) |
| The change in the manifest does not show | `dotnet eavfw generate`, and look at `crm-portal-next-dev`. `crm-portal` shows it after the next start |
| A workflow answers 401 | There is no handler that says who may start it. See [server-code.md](server-code.md#write-one) |

## Tests

- **The test of the app never gets a healthy app.** It starts the app on the same ports. `aspire stop` first.
- **`libgbm.so`, `libatk-bridge-2.0.so` or another library.** Chromium lacks something: `npx playwright install-deps chromium`. If only the browser is missing: `npx playwright install chromium`.

## When it is not in the app

If the cause is in EAVFW itself, do not change files in `node_modules` or in the cache of NuGet. Make the smallest example that shows it, tell the user, and offer to write an issue: the UI and the docs are [EAVFW](https://github.com/EAVFW/EAVFW), the server and the AppHost [EAVFramework](https://github.com/EAVFW/EAVFramework). Leave names, addresses and records of the user out of it.
