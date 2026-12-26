# Change the manifest

How to write entities, attributes, relations, lists, forms, the menu, rules, wizards and languages. Examples to copy are in [manifest-patterns.md](manifest-patterns.md). What a change does to the tables is in [versions-and-tables.md](versions-and-tables.md).

## The steps

1. **Read first.** `dotnet eavfw show Company` gives the names of one entity. Look in `manifest.json`, and in `manifest.<name>.json` beside it if there are any, for how the others are written. Follow their names, layouts and variables.
2. **Begin a new version** when the tables change: `dotnet eavfw new-version`. A list, a form, a menu, a label, a rule or a translation needs none.
3. **Edit.** An entity without `views` gets a list, and one without `forms` a form with its attributes. When it has them, a new attribute that people are to see goes in three places: `attributes`, the `columns` of the view, and the `columns` of the form.
4. **Generate:** `dotnet eavfw generate`. It checks first. Read the changes in the tables and see that they are what you meant.
5. **Do what `next` says**, and look at the list and the form in the app. Make a record, save it, and open it again. See [start-and-check.md](start-and-check.md).

## Must do

- Give every entity a `pluralName` and one attribute with `"isPrimaryField": true`. Lookups show it, and the search looks in it.
- Write `required`, `maxLength`, `minimum` and `options` inside `type`: `"type": { "type": "text", "required": true }`. Write `default`, `description`, `readonly` and `validation` beside it.
- Write `readonly` in small letters.
- In filters and expressions, use logical names: `closingdate`, `companyid`. In `columns`, `keys` and `fields`, use the keys of the manifest: `Closing Date`, `Company`.
- Do not give an attribute the plural name of an entity that points at its record. When `Note` (plural `Notes`) has a lookup to `Deal`, the deal gets a list `Notes`, and cannot also have an attribute `Notes`. The server then stops with "Many to Many navigation properties must be collections".
- Compare a choice with its number, and only with `eq` and `ne`.

## Which type

| Type | For | Good to know |
| --- | --- | --- |
| `string`, `text` | One line | 100 characters without `maxLength`. `"format": "email"`, `"phone"`, `"url"` or `"html"` changes how it is shown |
| `multilinetext` | Notes | No limit |
| `integer`, `decimal` | Numbers | `decimal` has 4 decimals. Change it with `"sql": { "precision": 18, "scale": 2 }` |
| `boolean` | Yes or no | Give a required one a `default`: the form does not ask for it |
| `date`, `datetime`, `time` | Days and times | |
| `choice` | One of a few options that seldom change | The number is stored. Never give it to another option |
| `choices` | Several options at once | Needs `name` and `pluralName`. Cannot be a column in a list, and cannot be sorted or filtered |
| `lookup` | Another record | The other entity needs a primary field |
| `polylookup` | A record of one of several kinds | Begin with `"inline": true` |
| `binary` | A file | Cannot be a column in a list |

Choose a `choice` when the developer decides the options. Choose an entity and a lookup when the users add options themselves.

## Relations

- Write a relation once, on the side with one: the deal has the lookup to its company.
- The list of deals on the form of the company is `forms` **on the lookup**, with a place in the form of the company. Give it a section of its own.
- Many to many is an entity of its own with two lookups and a key over both.
- Deleting: nothing written, or `restrict`, keeps the company while a deal points at it. `cascade` deletes the deals too. `setnull` empties the lookup. Ask before you write `cascade`.
- `filter` on a lookup limits what can be chosen: `"companyid eq {{record/companyid}}"`. Put quotes around the braces when the value is a text.
- Entities that share attributes, but nothing points at all of them: share the attributes with `[merge()]`. When a lookup must point at both kinds: a base entity with `TPT`, in one step only.

## Lists

- The first view opens. Several views give a menu to choose from.
- `filter` is OData with logical names. `companyid eq null` finds records without a company. `company/city eq 'Bergen'` reaches through a lookup, without `id`.
- Write fixed dates in a filter: `closingdate ge 2026-01-01`. For a list that moves with the day, such as "Won this year", first try the filter on the API of the app ([server-code.md](server-code.md#the-api)). If the server refuses it, make a page of your own, and tell the user why.
- `roles` on a view, a column, a command or an entry in the menu decides what is shown, and not what the server gives out.

## Forms

- `layout` names tabs, columns and sections. `columns` places the attributes in them. All three of `tab`, `column` and `section` must be keys in `layout`.
- The first tab must have everything a new record needs. The others open when the record has been saved.
- The first form must be of the type `Main`. `Modal` is the dialog of a lookup, and `QuickCreate` the small form of a related list.

## Rules

- An expression is a call: `@equal(formvalue('stage'), 3)`. There are no operators. `greater(a, b)` is a > b.
- `visible`, `required` and `readonly` take one, on a field in the form. A field that is not shown is not checked.
- `validation` on an attribute only warns.
- Expressions and limits help in the form. **What must hold also through the API is a plugin,** see [server-code.md](server-code.md#a-plugin). Tell the user which of the two you made.
- `required` in `type` makes the column refuse empty values too, but only from the version after the one that adds the attribute.

## Wizards

A wizard asks for the fields step by step. It collects values, and **a workflow makes the record**: without one, nothing is created. See [server-code.md](server-code.md#a-workflow). If the user only wants fewer fields, make a form.

## Languages

- Do not translate `displayName` or `pluralName` themselves, since the names of the tables follow them. Write `locale` beside them.
- The language of the app is `locale` in `src/settings.ts`: `1033` is English and `1030` Danish. The words of the framework are in those two.
- Titles of views and names of areas have one language.

## What cannot be in the manifest

Say so, and offer the other way:

| Wish | Where it goes |
| --- | --- |
| A value from another record, or a number in a row such as D-2026-0001 | A plugin |
| A mail, a job or something that takes long | A workflow |
| A field, a cell or a page that looks another way | An extension, see [screens.md](screens.md) |
| Who may read or change something | Permissions, see [users-and-roles.md](users-and-roles.md) |

For a word you do not find here, `src/Crm.Models/manifest.schema.json` says what is allowed in each place, and `dotnet eavfw lint --explain all` what the linter looks for.
