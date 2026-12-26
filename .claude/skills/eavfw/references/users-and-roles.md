# Users and roles

Test users on this machine, colleagues, what a role sees and what it may do, and signing in.

## Two different things

| What | Where | What it does |
| --- | --- | --- |
| What a role **sees** | `roles` in `manifest.json` | Hides a menu entry, a view, a field or a command. It protects nothing |
| What a role **may do** | Permissions on the role, as records in the app. Or a rule in C# | Decided on the server, for every way to the data |

When the user says "only managers may …", do both, and tell them so.

## Add a test user

The people are in `apps/Crm.AppHost/testusers.json`. The AppHost adds them when it starts. With Microsoft sign-in they are also in the list you pick from at **Sign in with Microsoft**. With sign-in by mail, their mail is under **Read mail here** in the dashboard.

1. Decide the role of each person. A new app has one, `System Administrator`, which may do everything. A person without a role can sign in, but sees no records. If it is not clear what a role is for, ask.

2. Add an object for each person:

   ```json
   { "name": "Kim Example", "email": "kim@example.test", "jobTitle": "Sales", "roles": ["Seller"] }
   ```

   - `email` is who the person is, and is there once. **Use an address that ends in `.test`,** never the one of a real person.
   - `roles` has the names of security roles, or `[]`. **One that is not there is made, without any permission.** So look at the spelling of one that should be there already.
   - `jobTitle` is shown at sign-in. It gives no rights.
   - There are no other words. A mistake stops the start, with a message that says what is not right.

3. Start again. The file is read when the AppHost starts, so it is not enough to restart one resource:

   ```bash
   aspire stop
   aspire start
   aspire wait crm-portal --timeout 900
   ```

4. Check: `aspire logs crm-model --search "test user"`. `[EAVFW TEST USERS READY]` lists everybody, and a warning names each role that was made.

5. If a role was made, [give it permissions](#give-a-role-permissions). Until then its people sign in and see nothing.

6. Tell the user the address of the app, which people to pick, and what each may do.

Test users are for this machine only. On a server you [add a colleague](#add-a-colleague) in the app.

## Give a role permissions

A role is a record in the database of this machine, with a record for each thing it may do. Somebody else who starts the app gets the role from `testusers.json`, and must give it permissions too. The names are the plural name of an entity and an action:

| Permission | The person can |
| --- | --- |
| `CompaniesReadGlobal` | See all companies |
| `CompaniesRead` | See those they own. You own the records you make |
| `CompaniesCreate` | Make one |
| `CompaniesUpdate` | Change one |

To choose a company on a deal, the role must also read companies. For a rule of your own, such as who may delete a deal that is won, write [a plugin](#a-rule-that-permissions-cannot-say). A permission works at once, and a new role when the person signs in the next time.

**By hand:** sign in as `dev@example.test`, open **Security Roles** and the role, and use **New Security Role Permission** on its tab **Permissions**, once for each.

**Many at once:** sign in as `dev@example.test` in a browser, and run this in the console of the page. It finds the role or makes it, and gives it what it does not have. Change the first two lines. If you cannot use a browser, give the script to the user and wait.

```js
const name = 'Seller'
const pattern = /^(Companies|Contacts|Deals)(ReadGlobal|Create|Update)$/

const get = async (query) => {
  const answer = await fetch(`/api/entities/${query}`, { credentials: 'include' })
  if (!answer.ok) throw new Error(await answer.text())
  return (await answer.json()).items
}
const add = async (entity, record) => {
  const answer = await fetch(`/api/entities/${entity}/records`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(record),
  })
  if (!answer.ok) throw new Error(await answer.text())
  return (await answer.json()).id
}

const permissions = (await get('Permissions?$select=id,name&$top=5000')).filter((one) => pattern.test(one.name))
if (permissions.length === 0) throw new Error('No permission has such a name')
const roles = await get('SecurityRoles?$select=id,name&$top=1000')
const role = roles.find((one) => one.name.toLowerCase() === name.toLowerCase())?.id ?? (await add('SecurityRoles', { name }))
const given = await get(`SecurityRolePermissions?$select=permissionid&$filter=securityroleid eq ${role}&$top=5000`)
for (const permission of permissions)
  if (!given.some((one) => one.permissionid === permission.id))
    await add('SecurityRolePermissions', { securityroleid: role, permissionid: permission.id })
console.log(name, permissions.map((permission) => permission.name))
```

`/ReadGlobal$/` reads everything, also users and settings. Give that only when the user asked for it.

## What a role sees

`roles` has the names of the roles that see something. On an entry in the menu, a view, a column, a field of a form or a command:

```json
"sitemap": {
  "app": "DefaultApp", "area": "Sales", "group": "Customers",
  "roles": { "allowed": ["Seller", "System Administrator"] }
}
```

An administrator is not let in by itself: write that role too. To hide a whole area, put it on each entity in the area. An app from the template has `variables.sitemaps.Administration`, which its entities share.

**A role that sees Sales and nothing else** needs `roles` on what it should not see, and permissions to read only what is in Sales.

**Users in the menu:** give `System User` a `sitemap` with `"[variables('sitemaps').Administration]"`, a view with `Name` and `Email`, and a form. No table changes.

## A rule that permissions cannot say

A plugin sees who saves, through `context.User`. It has a claim `role` for each role, and `sub` with the id:

```csharp
[PluginRegistration(EntityPluginExecution.PreValidate, EntityPluginOperation.Delete)]
public class DeleteCompanyPlugin : IPlugin<DynamicContext, Company>
{
    public Task Execute(PluginContext<DynamicContext, Company> context)
    {
        if (!context.User.HasClaim("role", "Manager"))
            context.AddValidationError(x => x.Name, "Only a manager can delete a company", "Name");

        return Task.CompletedTask;
    }
}
```

**A plugin runs on a save, and not on a read.** For "may only read the deals of their own region", see first if ownership is enough: `DealsRead` shows the deals a person owns. If not, the rule belongs in the query on the server. Say what you found before you build it, and test it through the API: a list, one record by its id, a count, and a `$filter` and `$expand` from another entity.

## Test access

A hidden button says nothing about the server. Test through the API, in a browser, as each person:

1. Sign in, and see who you are on `/.auth/me`: `role` is a text, or a list with several.
2. In the console, try to read, create, change and delete one record that you made for the test. Look at the status. 401 with `NO_CREATE_PERMISSION` is a no, and so is a list without the record.
3. Sign out, and do the same as a person without the role.
4. Give the user a table with what you tried and what the server **answered**. Write what you saw, also when it is not what they expect, and do not guess the rest.

`tests/Crm.Tests` can test a plugin with a user of its own: see [server-code.md](server-code.md#tests). Its sample lets everybody save, so it does not test permissions.

## Add a colleague

In the app, on a server or here, as an administrator: **System Users**, **New**, the name and the mail address they have at Microsoft. Save, and add **New Security Role Assignment** on the tab with roles. Without the user, nobody is let in, also with a right password. For many people with the same roles, use a **Security Group**.

"Add Grace, so I can sign in as her" on this machine is a test user.

## Remove a person or a role

The AppHost only adds. What you take out of the file stays in the database, so delete it in the app too, as `dev@example.test`:

- A role of a person: the row in **Security Role Assignments**.
- A person: first take them out of the file. Then delete their rows in **Security Role Assignments**, in `/entities/signin/`, and last in `/entities/systemuser/`. The last two are not in the menu.

## Sign-in

`builder.AddMicrosoftTenant` in `AppHost.cs` is a Microsoft tenant on this machine, without passwords. The app has the same code on a server, with three other settings.

**The real tenant** needs an app registration in Microsoft Entra. The user makes it, or somebody who may:

1. **App registrations**, **New registration**, **Accounts in this organizational directory only**.
2. **Redirect URI**, **Web**: `https://crm.example.com/.auth/login/MicrosoftEntraId/callback`. It is the address people see, with `https`.
3. From **Overview**: the application (client) ID and the directory (tenant) ID. From **Certificates & secrets**: a new client secret, and the day it expires.

The app takes them from `EAVEasyAuth__MicrosoftEntraId__ClientId`, `__TenantId` and `__ClientSecret`, as environment variables on the server. **Do not ask the user to write the secret to you.** Tell them where to put it.

**A link in a mail** is the other way to sign in, with or without Microsoft. [The page about sign-in](https://docs.eavfw.com/server/sign-in.md) has the code for both and the settings for the mail server.

## An app without test users

It needs EAVFramework 5.2 or later in `Directory.Build.props`, and the extension SecurityModel. In `AppHost.cs`:

```csharp
var users = builder.ReadTestUsers();   // testusers.json, beside the AppHost
```

Then `.WithTestUsers(users)`, last after `.WithEAVModel<…>(…)`. Give the Microsoft tenant the same people, if the app has one:

```csharp
foreach (var user in users)
    tenant.AddUser(user.Email, user.Name, user.JobTitle, user.Roles);
```

Then make `testusers.json`, a list with the developer as its first person.
