# Code on the server

Plugins, workflows, the API, settings and tests. The examples have a `Deal` with a `Name`, a `Value` and the choice `Stage`: New 0, Offer Sent 1, Won 2, Lost 3.

## Which one

| The task | Write |
| --- | --- |
| Refuse a save, fill in a value, make other records together with a save | A plugin |
| Tell another system after a save, quickly | A plugin that is `Async` |
| Several steps, a mail that must be tried again, a schedule, a button that starts work | A workflow |
| Decide who may read or change something | Permissions first, see [users-and-roles.md](users-and-roles.md#a-rule-that-permissions-cannot-say) |

## The steps

1. If it needs a new attribute, change the manifest first and run `dotnet eavfw generate`. The C# classes come from it.
2. Write the test and see it fail. Then write the code.
3. `dotnet build` in the root. Read the warnings that begin with `EAVFW`:

   | Code | What is wrong |
   | --- | --- |
   | `EAVFW001` | A plugin that is never registered. Give it `[PluginRegistration]` |
   | `EAVFW002` | `[PluginRegistration]` on a class that is not an `IPlugin` |
   | `EAVFW003` | The result of a save is not looked at. A save that is refused does not throw |
   | `EAVFW004` | A plugin saves by itself. Take the call away |
   | `EAVFW005` | A workflow that the manifest names is not registered |

4. `dotnet test tests/Crm.Tests`.
5. Get it into the app that runs, without starting everything again: `aspire resource crm-portal rebuild`, and `aspire wait crm-portal --timeout 900`.
6. Try it in the app: once where it says yes, and once where it says no.

## A plugin

In `src/Crm.BusinessLogic`. The app finds it by its attributes:

```csharp
using System.Threading.Tasks;
using Crm.Models;
using EAVFramework;
using EAVFramework.Plugins;

namespace Crm.BusinessLogic
{
    /// <summary>A deal can be won only when it has a value.</summary>
    [PluginRegistration(EntityPluginExecution.PreValidate, EntityPluginOperation.Create)]
    [PluginRegistration(EntityPluginExecution.PreValidate, EntityPluginOperation.Update)]
    public class CheckDealPlugin : IPlugin<DynamicContext, Deal>
    {
        public Task Execute(PluginContext<DynamicContext, Deal> context)
        {
            var deal = context.Input;
            if (deal.Stage == DealStage.Won && deal.Value is null)
                context.AddValidationError(x => x.Value, "A won deal needs a value", "Value");

            return Task.CompletedTask;
        }
    }
}
```

`Deal` and the enum are made from the manifest: a class for each entity, and an enum for each choice, with the `name` in its type or the name of the attribute with `Options` after it. If you are not sure of the name, look in `src/Crm.Models/obj` after a build.

| When | Use it to |
| --- | --- |
| `PreValidate` | Check, and refuse |
| `PreOperation` | Fill in values: write to `context.Input` |
| `PostOperation` | Make or change other records with `context.DB.Add(…)`. All are saved, or none |
| `PostOperation` with `mode: EntityPluginMode.Async` | Tell others. The record is saved already, so catch and log what goes wrong |

- **Never call `SaveChangesAsync` in a plugin.** The save that is under way takes your records along.
- Write an attribute for each operation: `Create`, `Update`, `Delete`. A rule nearly always needs both of the first two.
- An update has the whole record in `context.Input`, also what did not change.
- The constructor takes any service. `context.User` is who saves, and `context.Operation` which one it is.
- `order:` decides between plugins at the same time, lowest first. Leave it out if you can.
- For a text in several languages, give `new ValidationError { Code = …, Error = …, AttributeSchemaName = "Value", EntityCollectionSchemaName = "Deals" }`, from `EAVFramework.Validation`, and write the texts in `errorMessages` in the manifest.

### A number in a row

Two people can save at the same moment, so the highest number plus one is not enough. Put a unique key on the number in the manifest, so the database refuses the second one, and let the code try again. Or take the number from a sequence in the database, on PostgreSQL and SQL Server. Test it with several saves at the same time.

### From your own services

```csharp
db.Add(new Deal { Name = "New website", Stage = DealStage.Won });
var result = await db.SaveChangesAsync(user);
foreach (var error in result.Errors)
    logger.LogWarning("Not saved: {Error}", error.Error);
```

`db` is `EAVDBContext<DynamicContext>` from the constructor, and `user` the `ClaimsPrincipal` the save is for. The plugins run here too.

## A workflow

**A button that only fills in the form and saves needs no server.** The manifest is enough:

```json
"won": {
  "text": "Mark as won",
  "workflow": {
    "actions": {
      "fill": { "type": "UpdateRecord", "inputs": { "data": { "stage": 2 } } },
      "store": { "type": "SaveForm", "runAfter": { "fill": ["Succeeded"] } }
    }
  }
}
```

### Install the engine, once

1. `dotnet eavfw new-version`, since it brings two tables.
2. `dotnet tool run eavfw-manifest install EAVFW.Extensions.WorkflowEngine`. It adds the entities `Workflow` and `Workflow Run` and a package to the models project.
3. `dotnet eavfw generate`.
4. In `Startup.cs` of the app:

   ```csharp
   using EAVFW.Extensions.WorkflowEngine;
   using WorkflowEngine.Core;

   // In ConfigureEAVFW
   builder.AddWorkFlowEngine<DynamicContext, WorkflowRun>("<id of the user that runs are saved as>");

   // In MapEndpoints
   endpoints.MapWorkFlowEndpoints<DynamicContext, WorkflowRun>();
   endpoints.MapAuthorizedHangfireDashboard();
   ```

   The user must be in the database. The first administrator is: the id is in `WithEAVModel` in `AppHost.cs`.
5. Without more, the jobs are kept in SQL Server. With another database, add the package `Hangfire.PostgreSql` or `Hangfire.Storage.SQLite`, and give SQLite a file of its own:

   ```csharp
   .UseWorkflowJobStorage((sp, hangfire) => hangfire.UsePostgreSqlStorage(options =>
       options.UseNpgsqlConnection(sp.GetRequiredService<IConfiguration>().GetConnectionString("ApplicationDB"))));
   ```
6. The jobs are on `/.well-known/jobs`.

### Write one

```csharp
public class SendOffer : WorkflowEngine.Core.Workflow, IWorkflowInputs<SendOfferInput>
{
    public SendOffer()
    {
        Id = Guid.Parse("5d0c1b0e-6a0f-4c55-9f0a-7d6f2a1c9b10");
        Version = "1.0";
        Manifest = new WorkflowManifest
        {
            Triggers = { ["Manual"] = new TriggerMetadata { Type = "Manual" } },
            Actions =
            {
                ["Send"] = new ActionMetadata
                {
                    Type = nameof(MailOffer),
                    Inputs =
                    {
                        ["dealId"] = "@triggerBody()?['recordId']",
                        ["message"] = "@triggerBody()?['payload']?['Message']",
                    },
                },
                ["Mark"] = new ActionMetadata
                {
                    Type = nameof(MarkDeal),
                    RunAfter = { ["Send"] = ["Succeded"] },
                    Inputs = { ["dealId"] = "@outputs('Send')?['body']?['dealId']" },
                },
            },
        };
    }
}

public record MarkDealInput(Guid DealId);

public class MarkDeal(EAVDBContext<DynamicContext> db) : IActionImplementation<MarkDealInput>
{
    public async ValueTask<object> ExecuteAsync(IRunContext context, IWorkflow workflow, IAction<MarkDealInput> action)
    {
        var deal = await db.Set<Deal>().FindAsync(action.Inputs.DealId);
        deal.Stage = DealStage.OfferSent;
        db.Update(deal);

        var result = await db.SaveChangesAsync(context.GetRunningPrincipal());
        if (result.Errors.Any())
            throw new InvalidOperationException(string.Join(", ", result.Errors.Select(error => error.Error)));
        return new { dealId = deal.Id };
    }
}
```

- The classes need `using WorkflowEngine.Core;`, and `EAVFramework.Endpoints` for the database. `MailOffer` is an action of yours, like `MarkDeal`.
- Give each workflow a new `Id`, and keep it.
- **On the server the status is spelled `Succeded`.** In the actions of the manifest it is `Succeeded`.
- The first action has no `RunAfter`. Each other one names the one before it.
- What an action returns is its `body`. An exception makes it `Failed`.
- An action can run again after a failure. So make it safe to run twice, above all when it sends or creates something.

Register it in `ConfigureEAVFW`, and say who may start it. **Until there is a handler, each start is answered with 401.** `Seller` is the name of a role here, and the two requirements are in `EAVFW.Extensions.WorkflowEngine.Endpoints`:

```csharp
builder.Services.AddWorkflow<SendOffer>().AddAction<MailOffer>().AddAction<MarkDeal>();
builder.Services.AddScoped<IAuthorizationHandler, RunWorkflowHandler>();

public class RunWorkflowHandler : IAuthorizationHandler
{
    public Task HandleAsync(AuthorizationHandlerContext context)
    {
        if (!context.User.HasClaim("role", "Seller")) return Task.CompletedTask;

        foreach (var requirement in context.PendingRequirements.ToList())
            if (requirement is RunWorkflowRequirement or RunRecordWorkflowRequirement)
                context.Succeed(requirement);
        return Task.CompletedTask;
    }
}
```

- **On a button:** `"sendOffer": { "text": "Send offer", "workflow": "SendOffer" }` in the `ribbon`. On a list it gets the chosen rows, as `triggerBody()?['payload']?['selection']`.
- **Ask first:** `IWorkflowInputs<SendOfferInput>` makes the UI show a form for that class, with `[Required]` and `[Display(Name = "…")]` on its properties.
- **On a schedule:** a trigger `Type = "TimerTrigger"` with `Inputs = { ["cronExpression"] = "0 8 * * 1", ["timezone"] = "Europe/Copenhagen" }`. That is each Monday at 8. `runAtStartup` as `true` runs it once when the app starts, to try it. Take it out afterwards.
- **For a wizard:** the last action is a class with the name `UpdateWizardContext` that returns `new { values = new { price } }`, with logical names.

Mails in development are caught by the mail server: **Read mail here** in the dashboard. [The docs](https://docs.eavfw.com/server/workflows.md) have loops and the whole of each class.

## The API

| To | Send |
| --- | --- |
| Find records | `GET /api/entities/Deals?$select=name,value&$filter=stage eq 0&$orderby=value desc&$top=10&$count=true` |
| Read one | `GET /api/entities/Deals/records/{id}?$expand=company($select=id,name)` |
| Create | `POST /api/entities/Deals/records` |
| Change | `PATCH /api/entities/Deals/records/{id}`, with only what changes. `null` empties |
| Delete | `DELETE /api/entities/Deals/records/{id}` |

- `Deals` is the plural name without spaces. Attributes have logical names. `$expand` and filters through a lookup use it without `id`: `company/name eq 'Example Ltd'`.
- A list answers `{ "items": […], "count": 1 }`, and one record `{ "value": {…} }`.
- Records below it can be in the same request: `"activities": [{ "name": "Lunch" }]`. `"activities@deleted": ["<id>"]` removes some.
- A save that is refused gives 409 and `{ "errors": [{ "Error", "Code", "AttributeSchemaName" }] }`. Use `Code` in programs.
- It uses the cookie of the user who is signed in. To try a request, sign in in the browser and run there: `await (await fetch('/api/entities/Deals?$top=1', { credentials: 'include' })).json()`.

## A setting

Never write a key in a file in Git. Give the user this command to run with the real one, so that the key does not pass through you:

```bash
dotnet user-secrets set "Crm_Portal__Invoices__Key" "<the key>" --project apps/Crm.AppHost
```

`ForwardEnvironmentVariables` in `AppHost.cs` takes the name of the app off, with `_` for the dot, and the app reads `Invoices:Key` from `IConfiguration`. An address that is the same for everyone goes in `AppHost.cs`: `portal.WithEnvironment("Invoices__Address", "https://…")`. On a server both are environment variables. Then `aspire stop` and `aspire start`.

For a system you cannot reach from here, put it behind an interface of your own, and use a stand-in that writes to the log in development.

## Tests

| Test | Starts | Use it for |
| --- | --- | --- |
| `tests/Crm.Tests` | The API and your plugins in memory, with SQLite | Rules, plugins, access. Write these |
| `tests/Crm.AppHost.Tests` | Everything, with a browser | Signing in and one or two whole paths. It takes minutes, and needs Docker |

A test of a rule sends what the UI sends:

```csharp
[TestMethod]
public async Task AWonDealNeedsAValue()
{
    await using var app = await TestApp.StartAsync();

    var answer = await app.CreateClient().PostAsJsonAsync(
        "/api/entities/Deals/records", new { name = "New website", stage = 2 });

    Assert.AreEqual(HttpStatusCode.Conflict, answer.StatusCode);
    StringAssert.Contains(await answer.Content.ReadAsStringAsync(), "A won deal needs a value");
}
```

**If `tests/Crm.Tests` is not there,** take the project file and the class `TestApp` from [the page about testing](https://docs.eavfw.com/server/testing.md), and change `Crm` to your namespace. `TestApp` registers what `Startup.g.cs` does. Compare the two, and add what your app has more. Leave out the two default handlers and register the ones of the app when the test is about access.

```bash
dotnet eavfw generate
dotnet test tests/Crm.Tests
```

`dotnet eavfw generate` first, since the test reads the complete manifest. To show that a test is worth something, take the rule away, see the test fail, and put it back.

The test of the whole app uses the ports and the database of the app: `aspire stop`, and then `dotnet test tests/Crm.AppHost.Tests`. Tell the user before you stop it. In a browser test, somebody signs in like this:

```csharp
await page.GotoAsync($"{address}/account/login/");
await page.GetByText("Sign in with Microsoft").ClickAsync();
await page.Locator("[data-testid=sign-in-as][data-email='dev@example.test']").ClickAsync();
```
