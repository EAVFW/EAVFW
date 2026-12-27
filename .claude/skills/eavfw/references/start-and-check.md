# Start the app, and see that it works

Run everything in the root of the app. If the `aspire` MCP server of `.mcp.json` is connected, `list_resources`, `list_console_logs`, `list_structured_logs` and `list_traces` show the same as the commands.

## Before the first start

After a clone, and in a new worktree:

```bash
dotnet tool restore
dotnet eavfw generate
```

`docker info` must work, and `aspire --version` must be 17 or later. Without network or Docker, the app cannot start with Microsoft sign-in or the mail server.

## Start

Look first: `aspire ps` and `aspire describe`. The app may be running already, and somebody may be using it.

```bash
aspire start
aspire wait crm-portal --timeout 900
aspire describe
```

- **`aspire start` returns when the AppHost runs, and not when the app is ready.** The first build of the app takes minutes. `aspire wait` gives up after 120 seconds when you do not write a longer time.
- Never start the app after exit code 1 from `dotnet eavfw generate`.
- `aspire describe` has the address of the app and of the dashboard. Give both to the user.
- Do not use `aspire run`, which keeps the terminal.

## What to do after a change

| You changed | Do |
| --- | --- |
| React code in `apps/Crm.Portal/src` | Nothing. Look at the address of `crm-portal-next-dev`, which has hot reload |
| A view, a form, the menu or a rule in the manifest | `dotnet eavfw generate`, and load the page of `crm-portal-next-dev` again |
| An entity, an attribute or a key | `dotnet eavfw generate`, `aspire stop`, `aspire start` |
| C# in the app or in `src` | `aspire resource crm-portal rebuild` |
| `AppHost.cs`, `testusers.json`, a user secret | `aspire stop`, `aspire start` |

**`crm-portal` shows the UI as it was built at the start.** A change in the UI is there only after the next start.

`crm-model` in the dashboard has the buttons **Generate** and **Begin a new version**. They are for people, and run the same commands. Use the commands.

## The parts

`aspire describe --include-hidden` shows them all. Most names begin with that of the database, here `crm`:

| Resource | What it is | Good |
| --- | --- | --- |
| `crm-portal` | The app | `Running` and `Healthy` |
| `crm-portal-next-dev` | The UI with hot reload | `Running` and `Healthy` |
| `crm-model` | The tables, the first administrator, the test users | `Finished` |
| `crm-portal-npm-install`, `crm-portal-eav-build` | The packages, and the build of the UI | `Finished`, and hidden |
| `microsoft-tenant` | Microsoft sign-in on this machine | `Running` and `Healthy` |
| `mail-server` | Catches the mails | `Running` and `Healthy` |
| `sqlite-db`, or `postgres` and `postgres-db`, or `sqlserver` and `sql-db` | The database | `Running` and `Healthy` |
| Names with `-installer` or `-rebuilder` at the end | Helpers | `NotStarted` is right |

`Waiting` is not a fault: the part waits for one above it. Read `AppHost.cs` to see which of them this app has.

## The marks in the log

```bash
aspire logs crm-model
```

| In the log | It has |
| --- | --- |
| `[EAVFW DB CREATE READY]` | made the database |
| `[EAVFW MIGRATION READY]` | brought the tables up to the model |
| `[EAVFW TEST USERS READY]` | added the test users |
| `[EAVFW MODEL READY]` | finished |

Look for each by itself. The model tries again when the database is not ready, so an error with the marks after it went well in the end. `FailedToStart` means that it has given up. `[EAVFW BUILD READY]` is in the log of `crm-portal-eav-build`.

Do not copy lines from a log into a file, an issue or a commit. They can hold links and addresses.

## Look in the app

1. `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5100/health` answers 200. That is only the server.
2. With a browser: open the app, press **Sign in with Microsoft**, and pick `dev@example.test`. With sign-in by mail, write the address and take the link from **Read mail here** at `mail-server`. Use Chrome, Edge or Firefox: others may not keep the cookie on `http://localhost`.
3. Open what you changed. A list is at `/entities/company/`, with the logical name.
4. **Do what the user will do:** make a record, save it, load the page again. Try what must be refused too.
5. Look in the console of the browser for errors, and at a narrow window when the user has a phone.
6. Take a picture when the user asked to see it, or when the change is about how something looks.

Delete the records you made for the test, or tell the user which they are.

**No browser of your own to drive?** Take Playwright in a new folder outside the app. Do not search the disk for one.

```bash
LOOK=$(mktemp -d) && cd "$LOOK" && npm init -y && npm install playwright && npx playwright install chromium
```

Write `look.mjs` there, and run it with `node look.mjs`:

```js
import { chromium } from 'playwright';
const app = 'http://localhost:5100'; // the address in aspire describe
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (message) => message.type() === 'error' && console.log(message.text()));
await page.goto(app);
await page.getByText('Sign in with Microsoft').click();
await page.locator('[data-email="dev@example.test"]').click();
await page.waitForURL((url) => url.href.startsWith(app) && !url.pathname.startsWith('/.auth'));
await page.goto(`${app}/entities/company/`);
await page.waitForLoadState('networkidle');
console.log(await page.locator('body').innerText());
await page.screenshot({ path: 'companies.png' });
await browser.close();
```

**If you cannot get a browser:** `aspire stop`, then `dotnet test tests/Crm.AppHost.Tests`. It signs in, saves a record and leaves pictures in `screenshots`. Ask before you stop an app that somebody uses, and start it afterwards. If you can do neither, say that the change is not tried in the app.

## When asked if the app is healthy

Change nothing. Go through the parts, the marks and the sign-in, and answer with a table: what you looked at, good or not, and what you saw. Write "not checked" where you did not look. If something is wrong, quote the first error and go on with [errors.md](errors.md).
