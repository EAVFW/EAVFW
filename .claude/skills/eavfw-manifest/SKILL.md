---
name: eavfw-manifest
description: Change the data model of an EAVFW app in manifest.json - add or change an entity, an attribute, a lookup, a choice, a view, a form or a menu item, and bring the database along with a new version. Use for any request such as "add customers", "deals need a closing date", "show the city in the list", or a question about npm run gm and migrations.
user_invocable: true
---

# Change the manifest

An app's tables, API, C# classes, lists and forms all come from `src/<Namespace>.Models/manifest.json`. You change that file, and never the generated ones: `obj/manifest.g.json`, `obj/models` and the copies in `manifests`.

Examples to copy for each kind of change are in [reference/patterns.md](reference/patterns.md).

## Decide first whether the tables change

| You change                                            | New version first?                                    |
| ----------------------------------------------------- | ----------------------------------------------------- |
| An entity, an attribute, its type, a lookup or a key  | Yes, if the version you have is in a database already |
| A view, a form, the menu, a label or a rule in a form | No                                                    |

A version is applied once to each database. Without a new one, the column never turns up. If you do not know whether the app has been started, begin a new version.

## The steps

1. **Read.** Look in `manifest.json`, and in `manifest.<name>.json` beside it if there are any, for the entity and for how the others are written. Follow their way of writing names, layouts and variables.

2. **Commit**, and then **begin the version**, when one is needed. Do it before you edit:

   ```bash
   npm run gm
   git add . && git commit -m "…"
   dotnet tool run eavfw-manifest manifest new-migration src/Crm.Models
   ```

   It copies the complete manifest to `src/Crm.Models/manifests/` and raises `version` in `manifest.json`. Read what it prints, since it gives exit code 0 also when it did nothing. `Done` is right. `Please commit or stash your current changes` means that `manifest.json` is not committed. Make the folder `manifests` first if it is not there.

3. **Edit** `manifest.json`. An entity without `views` gets a list, and one without `forms` gets a form with all its attributes. When the entity has them, a new attribute that people are to see goes in three places: `attributes`, the `columns` of the view, and the `columns` of the form.

4. **Generate:** `npm run gm`. An error here is about the manifest, e.g. a lookup to an entity that is not there.

5. **Look for mistakes:** `dotnet tool run eavfw-manifest lint src/Crm.Models`. It finds what `npm run gm` accepts, such as a column in a view that is no attribute, and says what to write instead. `--explain <the name of the rule>` tells more. Correct the errors and the warnings about what you wrote.

6. **Start the app:** `aspire stop`, and `aspire start`. It brings the database up to date at every start. `aspire logs crm-model --tail 50` has `[EAVFW MIGRATION READY]` when it went well. Look at the entity in the app: open its list at `/entities/<entity>/`, make a record, save it. After a change that needs no new version, `npm run gm` is enough: load the page again at **Open the app with hot reload** in the dashboard. **Open the app** shows it after the next start.

7. **Commit** `manifest.json` together with the new file in `manifests`. Do not change that file later.

## Must do

- Give every entity a `pluralName` and one attribute with `"isPrimaryField": true`. Lookups show it, and search looks in it.
- Write `required`, `maxLength` and other settings of a value inside `type`: `"type": { "type": "text", "required": true }`.
- Keep the key of an attribute that has records. Another key is another column, and the old values are not in it. To change what people read, see "Change a name" in the reference.
- Filters and expressions use the logical name, in small letters without spaces: `closingdate`. A lookup ends in `id`: `companyid`. Take the names from `obj/manifest.g.json`.

## Never do

- Do not write tables or migrations by hand, and do not edit a file in `manifests`.
- Do not delete a database to get a change through, unless the person has said that nothing in it matters.
- Do not run a migration on a database that others use before the person has seen it and said yes. Tell them what goes away or changes type.

## A database that the AppHost does not update

That is one on a server, or SQL Server in an app whose `AppHost.cs` does not have `upgradeOnStart: true` in `WithSqlServerDB`. The tool says `Sqlite`, `PostgreSql` and `SqlServer`, where the template says `sqlite`, `postgresql` and `sqlserver`.

- **SQLite and PostgreSQL:**

  ```bash
  dotnet tool run eavfw-manifest sql apply --data-source PostgreSql \
    --connection-string "$CONNECTION_STRING" --project src/Crm.Models
  ```

  It may print nothing when it goes well. Look for the table or the column afterwards.

- **SQL Server:** `npm run eavfw-gen-migrations` writes the script `src/Crm.Models/obj/dbinit/init.sql`. Show it, and let the person choose how it is run. `dotnet tool run eavfw-manifest -- sql apply --help` has the options.
