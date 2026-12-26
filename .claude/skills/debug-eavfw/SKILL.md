---
name: debug-eavfw
description: Find out why an EAVFW app does not build, start or sign in, and fix it, from a catalogue of known errors for SQLite, PostgreSQL and SQL Server. Use when a build, a resource, a migration or a login fails.
user_invocable: true
---

# Find out why an EAVFW app fails

With an error message in hand, look for it below. Without one, begin with the steps. Read the log before you change anything, and tell the person what the log said.

## Steps without an error message

Run them in the root of the app, with the Aspire CLI 17. `crm` is the name of the database in the app, and most names begin with it. If the `aspire` MCP server of the app is connected, its tools show the same.

1. `aspire describe --include-hidden` shows the state of every part. If it finds no AppHost, run `aspire start` and read what it writes.
2. Take the first part that is neither `Running` nor `Finished`. Those after it only wait for it. `NotStarted` is right for names that end in `-installer` or `-rebuilder`.
3. Read its log. The first error counts, not the last:

   ```bash
   aspire logs crm-model
   aspire logs crm-portal-eav-build --include-hidden --tail 80
   ```

4. When every part is healthy and a page or a request still fails, read `aspire logs crm-portal --tail 80`, and `aspire otel logs crm-portal` and `aspire otel traces crm-portal` for the requests. An error of the browser is not there: open **Open the app with hot reload** in the dashboard, which shows it with its place in the code, or the console of the browser.

`/validate-eavfw` has the names of the parts and what a healthy app looks like.

## Known errors

### 1. `aspire start` does not start the app

- **Docker is not running.** Microsoft sign-in and the mail server need it with every database. `docker info` must work.
- **The Aspire CLI is too old.** `aspire --version` must be 17 or later. Update it with `dotnet tool update -g Aspire.Cli`.
- **It asks which AppHost.** Run it in the root of the app, where `aspire.config.json` is.
- **`Address already in use`, or a part that never gets healthy.** Another app has the port. The ports are 5100 for the app, 15100 for the dashboard and 15101 for Microsoft sign-in, and three more in `launchSettings.json` of the AppHost. Stop the other app, or change them as "Ports" in `README.md` of the app says.
- **Something about HTTPS or `ASPIRE_ALLOW_UNSECURED_TRANSPORT`.** The profile `http` in `apps/<Namespace>.AppHost/Properties/launchSettings.json` must have `"ASPIRE_ALLOW_UNSECURED_TRANSPORT": "true"` among its `environmentVariables`.

### 2. `credsStore` or `docker-credential-…` when Docker gets an image

The configuration of Docker names a helper that is not on this machine. It happens in a devcontainer that has the file of the host. Remove `credsStore` from `~/.docker/config.json`, and start again. Ask first: the person may use it for private images.

### 3. "Please build again", or `manifest.g.json` is not found

The complete manifest is not in Git, so it is missing after a clone. Run `dotnet tool restore` and `npm run gm`, and build again. If `npm run gm` fails, the error is in `manifest.json`: run `dotnet tool run eavfw-manifest lint src/<Namespace>.Models`.

### 4. `crm-portal-npm-install` or `crm-portal-eav-build` fails

Their logs have `[EAVFW NPM INSTALL FAILED]` or `[EAVFW BUILD FAILED]`, and the lines with `[BUILD ERROR]` before it say why. Run the same by hand in the root of the app, since that is quicker to repeat:

```bash
npm install --force
npm run build-app
```

- **A type error:** it names the file. Those in `src/extensions` are your own.
- **`ERESOLVE`:** install with `--force`, never with `--legacy-peer-deps`.
- **`Killed`, or "JavaScript heap out of memory":** the machine has too little memory left.

### 5. `crm-model` does not finish

It waits for the database, so read the log of `sqlserver` or `postgres` first. It tries again for about a quarter of an hour, and an error that is followed by `[EAVFW MODEL READY]` went well in the end. In the state `FailedToStart` it has given up.

- **An error after `[EAVFW DB CREATE READY]`** is about the tables. It names the entity or the column. Compare with `manifest.json` and the files in `manifests`.
- **SQL Server stops at once:** the container needs about 2 GB of memory.

After a correction: `aspire stop`, and `aspire start`.

### 6. A new entity or attribute has no table or column

A version of the manifest is applied once to each database. Either the change was made without a new version, or the app was not started again. See `/eavfw-manifest`, which also says how to bring a database up to date that the AppHost does not. Do not delete a database unless the person has said that nothing in it matters.

### 7. Sign-in fails

| What people see                                                    | Why, and what to do                                                                                                                                                                                 |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sign in with Microsoft** opens nothing                           | `microsoft-tenant` does not run. Read its log                                                                                                                                                       |
| Somebody is not in the list                                        | `apps/<Namespace>.AppHost/testusers.json` is read at the start: `aspire stop`, and `aspire start`                                                                                                   |
| "There is no user with this address"                               | Microsoft knows the person, and the app does not. Look for `[EAVFW TEST USERS READY]` in the log of `crm-model`, and for an error before it. For a real person on a server, add the user in the app |
| Signed in, but "There are no pages here for you yet" or no records | The person has no role. The log of `crm-model` says when a role in `testusers.json` does not exist. See `/add-test-users`                                                                           |
| Back at the sign-in page every time                                | The browser did not keep the cookie. Use Chrome, Edge or Firefox on `http://localhost`, and not the number of the machine                                                                           |
| No mail with a link                                                | Read it under **Read mail here** in the dashboard. No mail is sent to a real address from this machine                                                                                              |

On a server, the app stops at the start with "sign-in with Microsoft is not set up" when a setting is missing. The message names it.

### 8. The browser of the test does not start

A message about `libgbm.so`, `libatk-bridge-2.0.so` or another library: the machine lacks what Chromium needs. Run `npx playwright install-deps chromium`, or `npx playwright install chromium` when only the browser is missing.

### 9. The test of the app never gets a healthy app

The test starts the app by itself, on the same ports. Run `aspire stop` first.

## Where the code is

| Part                                  | Where                                                                                                                                           |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| What starts, and in which order       | `apps/<Namespace>.AppHost/AppHost.cs`, and `aspire/` in [EAVFramework](https://github.com/EAVFW/EAVFramework)                                   |
| The API, saving and permissions       | `Startup.cs` of the app, and `src/` in EAVFramework                                                                                             |
| The address of a page                 | `src/pages` and `src/navigation.ts` of the app                                                                                                  |
| Lists, forms and rules                | `@eavfw/core`, in `packages/core` of [EAVFW](https://github.com/EAVFW/EAVFW). How they look is in `packages/ui-shadcn` and `packages/ui-fluent` |
| Your own controls, commands and pages | `src/extensions` of the app                                                                                                                     |
