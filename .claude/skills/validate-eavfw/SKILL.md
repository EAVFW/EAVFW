---
name: validate-eavfw
description: Check that a running EAVFW app is healthy - its Aspire resources, database, migrations, logs, address and sign-in. Works for SQLite, PostgreSQL and SQL Server. Use after a first start, after a change of the manifest, or when someone asks whether the app runs.
user_invocable: true
---

# Check a running EAVFW app

Look, and report. Change nothing. For a fix, go on to `/debug-eavfw`.

## 0. Know what to expect

Read `apps/<Namespace>.AppHost/AppHost.cs`. It has the names of the resources, and the database:

| In `AppHost.cs`       | Resources of the database                      | Its type and state                      |
| --------------------- | ---------------------------------------------- | --------------------------------------- |
| `WithSqliteDB(…)`     | `sqlite-db`                                    | `SQLite`, `Running`. A file, no server  |
| `WithPostgreSqlDB(…)` | `postgres` and `postgres-db`                   | A container and its database, `Running` |
| `WithSqlServerDB(…)`  | A SQL Server and a database, often `sqlserver` | A container and its database, `Running` |

Do not report a missing SQL Server in an app that uses another database.

## 1. The state of each resource

Call `mcp__aspire__list_resources`. The tool and `aspire describe` do not find every app: one that was started with `dotnet run` can be listed by `aspire ps` and still not be read. Then use the dashboard at `http://localhost:15100`, with the sign-in link from the terminal of the AppHost. It has the same states and logs, at `/consolelogs/resource/crm-model` for example. Without a browser, say what you could not see. Be sure that what you read is this app, when several run.

The names begin with those in `AppHost.cs`, here `crm-portal` and `crm-model`:

| Resource                                         | Healthy                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| `crm-portal-npm-install`, `crm-portal-eav-build` | `Finished`. The log may say that it was skipped, as nothing had changed |
| `crm-model` (the tables and the administrator)   | `Finished`                                                              |
| `mail-server`                                    | `Running`                                                               |
| The database, see above                          | `Running`                                                               |
| `crm-portal-next-dev`                            | `Running`. Only there with `WithHotReload()`                            |
| `crm-portal-next-dev-installer`                  | `Not started` is right. The packages are there already                  |
| `crm-portal`                                     | `Running`, with an address                                              |

A first start takes several minutes. `Waiting` and `Starting` are not faults while something above them still makes progress in its log. Look again after a while before you call it a failure.

## 2. The logs

The marks below are in the **console log of the resource**, not among the structured logs. Call `mcp__aspire__list_console_logs` with its name, or open the log in the dashboard.

| Resource                 | Look for                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| `crm-portal-npm-install` | `[EAVFW NPM INSTALL READY]`                                                                         |
| `crm-portal-eav-build`   | `[EAVFW BUILD READY]`, or that the build was skipped                                                |
| `crm-model`              | `[EAVFW DB CREATE READY]`, `[EAVFW MIGRATION READY]`, `[EAVFW SIGNIN READY]`, `[EAVFW MODEL READY]` |

Ask for each of the four in `crm-model` by itself, and look for `Failed to` in the same log. The last mark alone is not enough. An error that is followed by the marks was tried again and went well.

`[EAVFW MODEL FAILED]` is written in the terminal where the AppHost runs.

## 3. The address and the sign-in

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5100/
```

Use the address of `crm-portal` if it is another one. 200 is right, and so is a redirect to a page that answers 200.

The best check is to sign in, if you can use a browser. It is the only one that shows that the database, the API and the frontend work together:

1. Open the app, write the mail address of the administrator, which is in `AppHost.cs`, and press **Login**.
2. Take the link from the mail in **Read mail here** at `mail-server`.
3. Open one list.

`crm-portal` can also have a link that signs in the administrator at once, as `signinlink` among its properties or after "Sign in with:" in its log. It is not always shown. Such a link signs in whoever has it, so do not copy it into a file, an issue or a commit.

## 4. Report

```
| Check          | Result    | What I saw                         |
| -------------- | --------- | ---------------------------------- |
| Database       | PASS/FAIL | SQLite, Running                    |
| Mail server    | PASS/FAIL | …                                  |
| Frontend build | PASS/FAIL | …                                  |
| Tables         | PASS/FAIL | The marks found and those missing  |
| Portal         | PASS/FAIL | Running, http://localhost:5100, 200 |
| Sign-in        | PASS/FAIL | Signed in and saw … / only the mark in the log   |
```

Write "not checked" where you did not look. When something fails, quote the first error in the log, not the last, and say what to do about it.
