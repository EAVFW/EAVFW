---
name: validate-eavfw
description: Check that a running EAVFW app is healthy - its Aspire resources, database, tables, test users, logs, address and sign-in. Works for SQLite, PostgreSQL and SQL Server. Use after a first start, after a change of the manifest, or when someone asks whether the app runs.
user_invocable: true
---

# Check a running EAVFW app

Look, and report. Change nothing. For a fix, go on to `/debug-eavfw`.

Run the commands in the root of the app. They need the Aspire CLI 17. If the `aspire` MCP server from the app's `.mcp.json` is connected, `list_resources`, `list_console_logs`, `list_structured_logs` and `list_traces` show the same.

## 0. Know what to expect

Read `apps/<Namespace>.AppHost/AppHost.cs`. It has the names of the resources, how people sign in, and the database:

| In `AppHost.cs`       | Resources of the database                                                 |
| --------------------- | ------------------------------------------------------------------------- |
| `WithSqliteDB(…)`     | `sqlite-db`. A file, no server                                            |
| `WithPostgreSqlDB(…)` | `postgres` and `postgres-db`                                              |
| `WithSqlServerDB(…)`  | `sqlserver` and `sql-db`, with `dbgate`, a page to look into the database |

Do not report a missing SQL Server in an app that uses another database.

## 1. The state of each resource

```bash
aspire describe --include-hidden
```

If it finds no AppHost, the app is not started: `aspire start` starts it. If it finds several, be sure that you read this one. Most names begin with that of the database, here `crm`:

| Resource                                         | What it is                                             | Healthy                                                             |
| ------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------- |
| `crm-portal`                                     | The app                                                | `Running` and `Healthy`, with the link **Open the app**             |
| `crm-portal-next-dev`                            | The UI with hot reload                                 | `Running` and `Healthy`                                             |
| `crm-model`                                      | The tables, the first administrator and the test users | `Finished`                                                          |
| `crm-portal-npm-install`, `crm-portal-eav-build` | The npm packages, and the build of the UI              | `Finished`. Hidden when they are done                               |
| `microsoft-tenant`                               | Microsoft sign-in on this machine                      | `Running` and `Healthy`. Not there when people sign in by mail only |
| `mail-server`                                    | Catches the mails of the app                           | `Running` and `Healthy`                                             |
| The database, see above                          |                                                        | `Running` and `Healthy`                                             |
| Names that end in `-installer` or `-rebuilder`   | Helpers of Aspire. Hidden                              | `NotStarted` is right                                               |

A first start takes several minutes. `Waiting` and `Starting` are not faults while something above them still makes progress in its log. `aspire wait crm-portal --status up --timeout 600` waits for you.

## 2. The logs

```bash
aspire logs crm-model
aspire logs crm-portal-npm-install --include-hidden --tail 20
aspire logs crm-portal-eav-build --include-hidden --tail 20
```

| Resource                 | Look for                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `crm-portal-npm-install` | `[EAVFW NPM INSTALL READY]`                                                                                                     |
| `crm-portal-eav-build`   | `[EAVFW BUILD READY]`. It also says when the build was skipped, as nothing had changed                                          |
| `crm-model`              | `[EAVFW DB CREATE READY]`, `[EAVFW MIGRATION READY]`, `[EAVFW TEST USERS READY]`, `[EAVFW SIGNIN READY]`, `[EAVFW MODEL READY]` |

Look for each mark in `crm-model` by itself, and for `Failed to` and `did not get the role` in the same log. The last mark alone is not enough. An error that is followed by the marks was tried again and went well. An app without `WithTestUsers` in `AppHost.cs` has no mark for test users.

`crm-model` in the state `FailedToStart` has given up. Its log says why.

## 3. The address and the sign-in

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5100/health
```

Use the address of `crm-portal` if it is another one. 200 is right.

The best check is to sign in, if you can use a browser. It is the only one that shows that the database, the API and the UI work together:

1. Open the app and press **Sign in with Microsoft**. Pick `dev@example.test`, or the administrator in `apps/<Namespace>.AppHost/testusers.json`. When people sign in by mail, write the address, and take the link from **Read mail here** at `mail-server`.
2. The first list opens. The address is `/entities/<entity>/`.
3. Open another list, and a record or an empty form.

Use Chrome, Edge or Firefox. Others may not keep the cookie of the sign-in on `http://localhost`.

Without a browser of your own, the app's test does it: `aspire stop`, and then `dotnet test tests/<Namespace>.AppHost.Tests`. It signs in and saves a record, and leaves pictures in `screenshots`. Ask before you stop an app that somebody is using, and start it again afterwards.

A link that signs in the administrator at once can be in the log of `crm-model`. Do not copy it into a file, an issue or a commit.

## 4. Report

```
| Check          | Result    | What I saw                                       |
| -------------- | --------- | ------------------------------------------------ |
| Database       | PASS/FAIL | SQLite, Running                                  |
| Tables         | PASS/FAIL | The marks found and those missing                |
| Test users     | PASS/FAIL | The addresses in the log                         |
| Microsoft      | PASS/FAIL | microsoft-tenant, Healthy                        |
| Mail server    | PASS/FAIL | …                                                |
| Frontend build | PASS/FAIL | …                                                |
| Portal         | PASS/FAIL | Healthy, http://localhost:5100, 200              |
| Sign-in        | PASS/FAIL | Signed in as … and saw … / only the marks in the log |
```

Write "not checked" where you did not look. When something fails, quote the first error in the log, not the last, and say what to do about it.
