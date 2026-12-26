# Patterns for manifest.json

The variables here, `audit`, `TAB_General` and `PrimaryInformation`, and the app `DefaultApp` are in a project from the template. Look under `variables` and `apps` in your own file, and use the names you find.

## An entity with a list and a form

```json
"Company": {
  "pluralName": "Companies",
  "sitemap": { "app": "DefaultApp", "area": "Sales", "group": "Customers" },
  "attributes": {
    "[merge()]": "[variables('audit')]",
    "Name": {
      "isPrimaryField": true,
      "type": { "type": "text", "maxLength": 100, "required": true }
    },
    "City": { "type": "string" }
  },
  "views": {
    "All Companies": { "columns": { "Name": {}, "City": {} } }
  },
  "forms": {
    "Main Information": {
      "type": "Main",
      "name": "Main Information",
      "layout": { "tabs": { "TAB_General": "[variables('TAB_General')]" } },
      "columns": {
        "Name": "[variables('PrimaryInformation')]",
        "City": "[variables('PrimaryInformation')]"
      }
    }
  }
}
```

- The key is one record, in the singular: `Company`, `Order Line`.
- `[merge()]` adds the owner, and who made and changed the record and when.
- Without `sitemap` the entity is not in the menu.
- `[variables('PrimaryInformation')]` is a place on the form: `{ "tab": …, "column": …, "section": … }`. The three must be keys in `layout`.

## Attributes

```json
"Email": { "type": { "type": "string", "format": "email" } },
"Notes": { "type": "multilinetext" },
"Closing Date": { "type": "date" },
"Value": { "type": { "type": "decimal", "minimum": 0 } },
"Is Active": { "type": "boolean", "default": true },
"Stage": {
  "default": 0,
  "type": { "type": "choice", "name": "DealStage", "options": { "Lead": 0, "Offer": 1, "Won": 2 } }
},
"Company": { "type": { "type": "lookup", "referenceType": "Company", "required": true } }
```

- With a `date`, `npm run gm` warns `Failed to generate jsonschema` and `NotImplementedException: date`. The manifest and the column are right all the same.
- Types: `string`, `text`, `multilinetext`, `integer`, `decimal`, `boolean`, `choice`, `choices`, `date`, `datetime`, `time`, `binary`, `guid`, `lookup`, `polylookup`.
- A text is 100 characters long without `maxLength`.
- The number of a choice is what is stored. Do not change the number of one that is in use; put new ones at the end. `name` becomes a C# enum, so use another name for each list of options.
- `referenceType` is the key of the other entity. That one needs a primary field.
- An attribute that is added to a table with records is empty in those, also when it is required. A person then has to fill it in the next time the record is saved.

## Views

```json
"views": {
  "All Deals": { "columns": { "Name": {}, "Company": {}, "Value": { "sorted": "descending" } } },
  "Won Deals": { "filter": "stage eq 2", "columns": { "Name": {}, "Value": {} } }
}
```

The first is the one that opens. The order of the columns is the order on the screen. A filter is OData, with logical names: `eq`, `ne`, `gt`, `lt`, `and`, `or`.

## Values that may not occur twice

Beside `attributes`, with the keys of the attributes:

```json
"keys": {
  "UQ_VatNumber": ["Vat Number"],
  "IX_Name": { "columns": ["Name"], "unique": false }
}
```

The second is only an index, for what people filter and sort by. Before you add a unique one to a table with records, see that no two have the same value.

## Change a name

To show another word and keep the column, copy `schemaName` and `logicalName` from `obj/manifest.g.json` before you change anything, and write all three:

```json
"Phone": {
  "displayName": "Telephone",
  "schemaName": "Phone",
  "logicalName": "phone",
  "type": { "type": "text", "maxLength": 40 }
}
```

For another language, use `locale`. It does not touch the column: `"locale": { "1030": { "displayName": "Telefon" } }`. `1033` is English and `1030` Danish.

## Check the columns of views and forms

`npm run gm` accepts a column that is no attribute. This says which ones there are. Change the path to yours:

```bash
node -e '
const { entities } = JSON.parse(require("fs").readFileSync("src/Crm.Models/obj/manifest.g.json", "utf8"));
let wrong = 0;
for (const [entity, { attributes = {}, views, forms }] of Object.entries(entities))
  for (const [kind, all] of Object.entries({ views, forms }))
    for (const [name, { columns }] of Object.entries(all ?? {}))
      for (const key of Object.keys(columns ?? {}))
        if (!(key in attributes)) { wrong++; console.log(`${entity}, ${kind} "${name}": no attribute "${key}"`); }
console.log(wrong ? `${wrong} to look at` : "All columns are attributes");
'
```

A line about an entity that came with an extension is not yours to fix.
