---
name: add-test-users
description: Add, change or remove the people you can sign in as in an EAVFW app on this machine. Use when somebody asks for a test user, a developer user, or a user with a certain role.
user_invocable: true
---

# Add test users

An app made from the template has this skill already, with its own names filled in. Follow that one if `.claude/skills/add-test-users` is in the app.

The people are in one file beside the AppHost, `apps/<Namespace>.AppHost/testusers.json`. The AppHost adds them to the database and gives them their roles when it starts. With Microsoft sign-in they are also in the Microsoft tenant on this machine, so they are on the page of "Sign in with Microsoft". With sign-in by mail, their mail is under **Read mail here** in the dashboard.

## Know the app

| Here                         | In your app                                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Crm`                        | The namespace: the first part of the folders in `apps`                                                                       |
| `crm-portal` and `crm-model` | The names of the app and of its model. `apps/Crm.AppHost/AppHost.cs` has them, and `aspire describe` shows them when it runs |
| `dev@example.test`           | The developer, an administrator. It is the mail address in `WithEAVModel` in `AppHost.cs`                                    |
| `http://localhost:5100`      | The address of the app, in `aspire describe`                                                                                 |

If there is no `testusers.json`, look for `WithTestUsers` in `AppHost.cs`. Without it the app does not read such a file: see [An app without test users](#an-app-without-test-users).

## The steps

1. Decide the role of each person. A new app has one role, `System Administrator`, which may do everything. A person without a role can sign in, but sees no records. For anything else, such as "a sales manager" or "someone who can only read", [make the role](#make-a-role) first, while the app runs.

2. Add one object for each person:

   ```json
   { "name": "Kim Example", "email": "kim@example.test", "jobTitle": "Sales Manager", "roles": ["Sales Manager"] }
   ```

   - `email` finds the person, and is used once. Use an address that ends in `.test`, never the address of a real person.
   - `roles` has the names of security roles that exist, or `[]`. It decides what the person may do.
   - `jobTitle` is only shown at sign-in. It gives no rights.

3. Start again, in the root of the app. The file is read when the AppHost starts, so it is not enough to restart one resource.

   ```bash
   aspire stop
   aspire start
   aspire wait crm-portal --status up --timeout 600
   ```

4. Check:

   ```bash
   aspire logs crm-model --search "test user"
   ```

   The line `[EAVFW TEST USERS READY]` lists everybody. An error says what is wrong, for example that a role does not exist.

5. Tell the person who asked which address to sign in with, where the app is, and what each role may do.

Test users are for this machine only: they are not part of the app on a server.

## Make a role

A role is a record in the database, with one permission for each thing it may do. The name of a permission is the plural name of an entity and an action:

| Permission                           | The person can             |
| ------------------------------------ | -------------------------- |
| `CustomersReadGlobal`                | see all customers          |
| `CustomersRead`                      | see the customers they own |
| `CustomersCreate`, `CustomersUpdate` | make, change customers     |

If it is not clear which entities a role is for, ask. Someone who can only read gets `ReadGlobal`, and nothing else.

By hand: sign in as `dev@example.test`, make the role in **Security Roles** and save. Then use **New Security Role Permission** on its tab **Permissions**, once for each permission.

With many permissions, sign in as `dev@example.test` in a browser and run this in the console of the page. If you cannot use a browser, give the script to the person who asked, and wait until the role is there. Change the first two lines. The pattern here gives a role that reads everything, also users and environment variables. `/^(Customers|Orders)ReadGlobal$/` reads two entities only, and `/^(Customers|Orders)(ReadGlobal|Create|Update)$/` also makes and changes them.

```js
const name = 'Read Only'
const pattern = /ReadGlobal$/

const add = async (entity, record) => {
  const answer = await fetch(`/api/entities/${entity}/records`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(record),
  })
  if (!answer.ok) throw new Error(await answer.text())
  return (await answer.json()).id
}
const answer = await fetch('/api/entities/Permissions?$select=id,name&$top=1000')
const permissions = (await answer.json()).items.filter((permission) => pattern.test(permission.name))
if (permissions.length === 0) throw new Error('No permission has such a name')
const role = await add('SecurityRoles', { name })
for (const permission of permissions)
  await add('SecurityRolePermissions', { securityroleid: role, permissionid: permission.id })
console.log(name, permissions.map((permission) => permission.name))
```

The role is only in the database on this machine. Somebody else who starts the app must make it too: until then, the log says that the app has no such role.

## Remove a person or a role

The AppHost only adds. What you take out of the file stays in the database, so delete it in the app too, as `dev@example.test`: select the row and press **Delete**.

- A role of a person: the row in **Security Role Assignments**.
- A person: first take them out of the file. Then delete their rows in **Security Role Assignments**, in http://localhost:5100/entities/signin/ and last in http://localhost:5100/entities/systemuser/. The last two are not in the navigation. The user cannot be deleted while a row still points at it.

## An app without test users

An app from an earlier template needs two lines in `AppHost.cs`, and EAVFramework 5.2 or later in `Directory.Build.props`. It also needs the extension SecurityModel, which has the users and roles.

```csharp
var users = builder.ReadTestUsers();   // testusers.json, beside the AppHost
```

Then `.WithTestUsers(users)`, last after `.WithEAVModel<…>(…)`. Give the Microsoft tenant the same people, if the app has one:

```csharp
foreach (var user in users)
    tenant.AddUser(user.Email, user.Name, user.JobTitle, user.Roles);
```

Then make `testusers.json`, with a list that has the developer as its first person.
