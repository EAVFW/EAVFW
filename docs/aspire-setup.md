# What Aspire starts

An app made from the template has an AppHost, `apps/<Namespace>.AppHost`. `aspire start` in the root of the app starts it, and it starts everything else in the right order: the database, the Microsoft tenant, the mail server, the app and the frontend with hot reload. The dashboard has the state, the log and the address of each part.

This page is for those who work on the framework. How to use it in an app is in [Aspire](../website/src/content/docs/server/aspire.mdx) on the website.

## Where the code is

| Package                                             | Where                          | What it has                                                                                   |
| --------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| `EAVFramework.Extensions.Aspire.Hosting`            | `external/eavframework/aspire` | The app, the model, test users, the mail server, SQL Server. Its `README.md` has every method |
| `EAVFramework.Extensions.Aspire.Hosting.PostgreSql` | The same                       | `WithPostgreSqlDB`                                                                            |
| `EAVFramework.Extensions.Aspire.Hosting.Sqlite`     | The same                       | `WithSqliteDB`                                                                                |
| `Agentics.Extensions.Aspire.MicrosoftTenant`        | NuGet                          | `AddMicrosoftTenant`, an emulator of Microsoft Entra ID                                       |

The AppHost itself comes from `external/eavfw-templates/templates/EAVFW/apps/__EAVFW__.AppHost`. `Dashboard.cs` beside it gives the links in the dashboard their names, and hides what is done.

## The AppHost

This is what the template makes with `--dataSource sqlite`, without the comments and the look of the sign-in page:

```csharp
var builder = DistributedApplication.CreateBuilder(args);

var users = builder.ReadTestUsers();

var portal = builder
    .AddEAVFWApp<Crm_Portal>("crm-portal", "build-app", "http")
    .WithHotReload()
    .ForwardEnvironmentVariables<Crm_Portal>()
    .WithSqliteDB(schema: "dbo")
    .WithMailPit()
    .WithEAVModel<Crm_Models, DynamicContext, Identity, Signin>(
        "crm-model",
        "dev@example.test",
        Guid.Parse("0b0e0e62-6a0c-4b57-9d0c-8f1a3c5e7d21"),
        "Dev Example")
    .WithTestUsers(users);

if (builder.ExecutionContext.IsRunMode)
{
    var tenant = builder
        .AddMicrosoftTenant("example.test", tenantId, options =>
        {
            options.HostPort = 15101;
            options.AllowUnknownUsers = false;
        })
        .AddAppRegistration("Crm Portal", clientId, clientSecret);

    foreach (var user in users)
        tenant.AddUser(user.Email, user.Name, user.JobTitle, user.Roles);

    portal
        .WithEnvironment("EAVEasyAuth__MicrosoftEntraId__Authority", tenant.GetIssuer())
        .WithEnvironment("EAVEasyAuth__MicrosoftEntraId__ClientId", clientId)
        .WithEnvironment("EAVEasyAuth__MicrosoftEntraId__ClientSecret", clientSecret)
        .WaitFor(tenant);
}

builder.ArrangeDashboard(portal);

builder.Build().Run();
```

| Method                                                        | What it does                                                                                                                                                                    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AddEAVFWApp<TProject>(name, npmBuildCommand, launchProfile)` | Adds the app, and two steps before it: `npm install --force`, and the build of the frontend. The build is skipped when the files are the same as last time                      |
| `WithHotReload()`                                             | Runs the script `dev` of the frontend beside the app                                                                                                                            |
| `ForwardEnvironmentVariables<TProject>()`                     | Gives the app the settings of the AppHost that begin with its name. `Crm_Portal__Mail__From` becomes `Mail__From`. Secrets go in the user secrets of the AppHost                |
| `WithSqliteDB`, `WithPostgreSqlDB`, `WithSqlServerDB`         | Adds the database. One of them, before `WithEAVModel`. `upgradeOnStart: true` lets SQL Server bring a database with tables up to date, as the other two do. The template has it |
| `WithMailPit()`                                               | Adds the mail server, and gives the app its address in `Smtp__Host` and `Smtp__Port`                                                                                            |
| `WithEAVModel<TModel, TContext, TIdentity, TSignin>(…)`       | Makes the tables from the complete manifest, with the first administrator                                                                                                       |
| `ReadTestUsers()`, `WithTestUsers(users)`                     | Reads `testusers.json`, and adds the people in it with their roles. It only adds. A role that is not there is made, without permissions                                         |

With SQL Server, `sqlserver` in the dashboard has a command that restores a `.bacpac` file, and `dbgate` is a page where you look into the database.

## The order

1. The database, the Microsoft tenant and the mail server start.
2. `npm install`, and then the build of the frontend.
3. The model: it makes the database if there is none, applies the versions of the manifest that it does not have, and adds the administrator and the test users. It tries again for about a quarter of an hour while a database server gets ready.
4. The app starts when the build and the model are done, and answers `/health`.

The steps write marks to their own log, for people and for tests:

| Log                      | Marks                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `crm-portal-npm-install` | `[EAVFW NPM INSTALL READY]`, or `[EAVFW NPM INSTALL FAILED]`                                                                    |
| `crm-portal-eav-build`   | `[EAVFW BUILD READY]`, or `[EAVFW BUILD FAILED]` after the lines with `[BUILD ERROR]`                                           |
| `crm-model`              | `[EAVFW DB CREATE READY]`, `[EAVFW MIGRATION READY]`, `[EAVFW TEST USERS READY]`, `[EAVFW SIGNIN READY]`, `[EAVFW MODEL READY]` |

The model also keeps a copy of the manifest it gave the database, `src/<Namespace>.Models/obj/manifest.applied.g.json`. `dotnet eavfw generate` compares with it. That is how it can say which tables change, and that a version is in the database already.

## The buttons on the model

`crm-model` has two buttons in the dashboard, for people:

| Button              | Runs                       |
| ------------------- | -------------------------- |
| Generate            | `dotnet eavfw generate`    |
| Begin a new version | `dotnet eavfw new-version` |

They run in the folder of the model and show the answer, and the second asks first. The app must have the tool `eavfw` in `.config/dotnet-tools.json`. They are the same commands as in a terminal, so change what they do in the tool and not here.

## Try a change

Use the skill `eavfw-scaffold-dev`. It makes an app in `sandbox/` with project references to `external/eavframework`. After a change there, run `aspire stop` and `aspire start` in the app.
