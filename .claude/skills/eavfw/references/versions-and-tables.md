# Versions and tables

When a new version is needed, how to change a name or a type without losing what is there, and how to bring a database up to date.

You do not write migrations. You change the manifest and give it a new version, and the framework finds what to change in the tables by comparing the versions.

## Does it need a new version

| You change | The tables | New version |
| --- | --- | --- |
| An entity, an attribute, a lookup or a key that is new | A new table, column, foreign key or index | Yes |
| The type or `maxLength` | The column is changed, when the database allows it | Yes |
| Another key | A **new, empty** column. The old one stays | Yes. First read [Change a name](#change-a-name) |
| Another display name, plural name or `schemaName` | Nothing, and the model then looks for a name that the tables do not have | Write the old names out instead |
| `required` on or off, on an attribute that is there | Nothing. Forms and the server follow it, the column does not | No |
| An entity or attribute that is gone | Nothing. The table or column stays, with what is in it | No |
| Views, forms, the menu, rules, `locale`, `description`, `roles` | Nothing | No |

`dotnet eavfw generate` lists the changes for your local database. When a change needs a version and the database has this one already, it stops with `version-in-use`.

To answer "does it need a new version?" without changing anything, compare with the last commit: `dotnet eavfw lint --since HEAD`, and use the table above. `generate` also writes nothing but files in `obj`.

## Begin a new version

```bash
dotnet eavfw new-version
```

It keeps the complete manifest of the version your database has in `src/Crm.Models/manifests/manifest.1.0.0.g.json`, raises `version` in `manifest.json` to `1.0.1`, and generates. It works before the edit and after it, and needs no commit.

- **Many changes can share a version** as long as no database has it. Do not begin one for each edit. Once you have started the app, your local database has the version, and the next change in the tables needs another.
- If it says that a version is begun already, go on with the edit.
- Exit code 1 means that it cannot see which version the database has. Do what the message says.
- Commit `manifest.json` and the new file in `manifests` together. The framework needs every version, so never change or delete a file there.
- If two branches both begun `1.0.1`, the one that is merged last must take the next number and keep the other's file.

## Change a name

First find out what the user wants to change.

**Only what people read.** Look up the names with `dotnet eavfw show Company`, write them out, and then change the display name. No table changes:

```json
"Phone": {
  "displayName": "Telephone",
  "schemaName": "Phone",
  "logicalName": "phone",
  "type": { "type": "string", "maxLength": 40 }
}
```

Without the two names, the model takes them from the new display name, and looks for a column `Telephone` that nobody has made: a column is never renamed. `generate` warns about it, with the lines to write. `schemaName` is the column, and `logicalName` the name in the API. For a lookup both end in `Id`: `CompanyId`, `companyid`. An entity also has `collectionSchemaName`, the table: `"pluralName": "Customers", "collectionSchemaName": "Clients"`. For another language use `locale` instead.

**Also the name in the API.** Keep the key and `schemaName`, and write the new `logicalName`:

```json
"Tel": {
  "displayName": "Phone",
  "schemaName": "Tel",
  "logicalName": "phone",
  "type": { "type": "string", "maxLength": 40 }
}
```

The column and its values stay. The old name is gone from the API, so look for it in the UI, in rules, in filters and in other programs that use the API, and tell the user which you found: `rg -w tel src apps`.

**Also the column.** The framework never renames a column. Ask if it is worth it, since nobody sees the name of a column. If it is: begin a version with a new attribute, with its own key, **beside** the old one. Start the app, copy the values with SQL, look at them, and only then take the old attribute out.

**Do not change the key.** A new key is a new attribute with an empty column. With the old `schemaName` written out it is worse: the change of the tables stops, because there is a column with that name already.

## An attribute that is required

**A new entity** can have required attributes from the start.

**A table with records** takes two versions:

1. Begin a version, and add the attribute with `required` and, if you want, a `default`. The column is made without the demand, and the records that are there are empty.
2. Give every record a value. `default` is only for new records. Ask the user which value the old ones get, then set it in the app or with SQL:
   ```sql
   UPDATE "Companies" SET "Country" = 'Denmark' WHERE "Country" IS NULL;
   ```
3. The next version puts the demand on the column, whatever else is in it. It stops if a record is still empty. So fill them in on **every** database before that version arrives there.

**`required` that you put on an attribute that is there already** never reaches the column. The form asks for it, and the column takes empty values.

## Remove an attribute or an entity

Take it out of the manifest, and out of views, forms, keys and rules. The column stays in the database with what is in it, and comes back when you write the attribute again.

If the column was made with the demand for a value, new records are now refused, since nobody gives it one. Take the demand off:

- PostgreSQL: `ALTER TABLE dbo."Companies" ALTER COLUMN "Region" DROP NOT NULL;`
- SQL Server: `ALTER TABLE dbo.Companies ALTER COLUMN Region nvarchar(100) NULL;`, with the type the column has.
- SQLite cannot do this to a table. Keep the attribute, take `required` away, set `readonly` and take it out of the forms. For a local database, a new one is simpler, if the user agrees.

Or leave the attribute in the manifest with a `default`, and off the forms.

## Another type

Tell the user what happens to the values, and wait for a yes.

- A longer `maxLength` is safe. A shorter one can fail, or cut texts.
- PostgreSQL and SQLite only make the changes in the table on [Data sources](https://docs.eavfw.com/server/data-sources.md). From text to a number is not one of them: the change stops with "this data source does not convert its values". SQL Server tries, and stops when a value does not fit.
- The way that always works is a new attribute with the right type beside the old one. Copy and check the values, and then remove the old one.
- The number of an option in a `choice` is what is stored. A new text for an option needs nothing. Another number for it changes what old records mean.

## A key on a table with records

A unique key fails when two records have the same value. Look first:

```sql
SELECT "VATNumber", COUNT(*) FROM "Companies" WHERE "VATNumber" IS NOT NULL GROUP BY "VATNumber" HAVING COUNT(*) > 1;
```

Show the user what you found, and let them decide which record keeps the value.

## Is the local database up to date

Look, without changing anything:

```bash
aspire logs crm-model
```

`[EAVFW MIGRATION READY]` after the last start is a yes. The app answers on `/.well-known/ready` too, and is unhealthy when a version is missing. The database lists its versions in the table `__MigrationsHistory`, as `dbo_1_0_1`. The one of the model is `version` in `manifest.json`.

The AppHost brings SQLite, PostgreSQL and SQL Server up to date at each start. In an older app, SQL Server is only filled when it is empty: `WithSqlServerDB(…, upgradeOnStart: true)` in `AppHost.cs` changes that.

With SQLite the file is in `apps/Crm.AppHost/.data`. There may be no program for it on the machine. Python can read it: `python3 -c "import sqlite3; …"`. Stop the app before you write to it.

### A new, empty database

All records on this machine are lost, also users and roles made in the app. Say that, and wait for a yes. SQLite: `aspire stop`, delete the folder `apps/Crm.AppHost/.data`, `aspire start`. PostgreSQL and SQL Server: `aspire stop`, find the volume with `docker volume ls`, show its name to the user, and remove that one.

Never do this to get a change through. A change that does not arrive needs a new version.

## A database that the AppHost does not update

That is each one on a server. Make the script, show it, and explain what it does. **Run it only when the user has said yes, and after a backup.**

- **The script:** `npm run eavfw-gen-migrations` writes `obj/dbinit/init.sql` in the root, for the kind of database of the app. For SQL Server it works from any earlier version, and is what you run.
- **PostgreSQL and SQLite:** the script is good to read, but do not run it on a database with tables. Let the tool change the database, from the version it has:
  ```bash
  dotnet tool run eavfw-manifest sql apply --data-source PostgreSql \
    --connection-string "$CONNECTION_STRING" --project src/Crm.Models
  ```
  To see what it will do, run it on a copy of the database first and compare the tables.

It takes `Sqlite`, `PostgreSql` and `SqlServer`, and `dotnet tool run eavfw-manifest -- sql apply --help` has the options. It may print nothing when it goes well: look at the table afterwards. The place of this step in a release is in [deploy-and-update.md](deploy-and-update.md#the-next-release).

### From C#

A test, or a small program, can call `MigrateAsync()` on `EAVDBContext<DynamicContext>`. In the app on a server it is a bad idea when several copies start at the same time, when the user of the app may not change tables, and when a failed change should stop the release and not the app. Tell the user that before you write it.
