# Patterns for manifest.json

Copy one and change the names. An app from the template has the variables `audit`, `TAB_General` and `PrimaryInformation` and the app `DefaultApp`. Look under `variables` and `apps` in your own file, and use what is there.

Each block says where it goes. In your file, `//` comments are allowed too.

## An entity with a list and a form

In `entities`:

```json
"Company": {
  "pluralName": "Companies",
  "sitemap": { "app": "DefaultApp", "area": "Sales", "group": "Customers", "order": 2 },
  "attributes": {
    "[merge()]": "[variables('audit')]",
    "Name": {
      "isPrimaryField": true,
      "type": { "type": "text", "maxLength": 100, "required": true }
    },
    "City": { "type": "string" },
    "VAT Number": { "type": { "type": "string", "maxLength": 20 } }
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
        "City": "[variables('PrimaryInformation')]",
        "VAT Number": "[variables('PrimaryInformation')]"
      }
    }
  }
}
```

- The key is one record, in the singular: `Company`, `Order Line`.
- `[merge()]` adds the owner, and who made and changed the record and when.
- Without `sitemap` the entity is not in the menu. That is right for order lines and other records people only meet inside another one.
- `[variables('PrimaryInformation')]` is a place on the form.

## Attributes

In `attributes`:

```json
"Email": { "type": { "type": "string", "format": "email" } },
"Notes": { "type": "multilinetext" },
"Closing Date": { "type": "date" },
"Value": { "type": { "type": "decimal", "minimum": 0, "sql": { "precision": 18, "scale": 2 } } },
"Probability": {
  "default": 50,
  "description": "How sure you are, from 0 to 100.",
  "type": { "type": "integer", "minimum": 0, "maximum": 100 }
},
"Is Active": { "type": "boolean", "default": true },
"Stage": {
  "default": 0,
  "type": {
    "type": "choice",
    "name": "DealStage",
    "options": {
      "New": 0,
      "Offer Sent": { "value": 1, "text": "Offer sent", "locale": { "1030": { "displayName": "Tilbud sendt" } } },
      "Won": 2,
      "Lost": 3
    }
  }
},
"Interests": {
  "type": {
    "type": "choices",
    "name": "Company Interest",
    "pluralName": "Company Interests",
    "options": { "Print": 1, "Web": 2, "Events": 3 }
  }
}
```

`name` of a choice becomes an enum in C#. Use another name for each list of options. New options go at the end, with new numbers.

## Lookups

In `attributes` of the deal:

```json
"Company": {
  "type": {
    "type": "lookup",
    "referenceType": "Company",
    "required": true,
    "cascade": { "delete": "restrict" }
  }
},
"Contact": {
  "type": {
    "type": "lookup",
    "referenceType": "Contact",
    "filter": "companyid eq {{record/companyid}}"
  }
}
```

One record only for each company, such as a contract, is `"index": { "unique": true }` inside `type`.

A record of one of several kinds:

```json
"About": {
  "type": {
    "type": "polylookup",
    "inline": true,
    "referenceTypes": ["Company", "Contact", "Deal"]
  }
}
```

It makes a lookup for each kind on the entity itself. So the entity can have no other attribute with one of those names.

## A list of related records on a form

On the lookup of the contact. `Main Information` is the key of a form on the company, and `tab`, `column` and `section` are places in **that** form:

```json
"Company": {
  "type": {
    "type": "lookup",
    "referenceType": "Company",
    "forms": {
      "Main Information": {
        "type": "Main",
        "tab": "CONTACTS",
        "column": "ONE",
        "section": "LIST",
        "view": "Short",
        "ribbon": { "new": { "supportQuickCreate": true } }
      }
    }
  }
}
```

In the `layout.tabs` of the form of the company, the tab for it:

```json
"CONTACTS": {
  "title": "Contacts",
  "columns": { "ONE": { "sections": { "LIST": {} } } }
}
```

`supportQuickCreate` opens a small form beside the page, and needs this in `forms` of the contact, after its `Main` form:

```json
"Quick": {
  "type": "QuickCreate",
  "layout": { "tabs": { "NEW": { "columns": { "ONE": { "sections": { "CONTACT": {} } } } } } },
  "columns": {
    "Name": { "tab": "NEW", "column": "ONE", "section": "CONTACT" },
    "Email": { "tab": "NEW", "column": "ONE", "section": "CONTACT" }
  }
}
```

A dialog for a new company from a lookup is the same with `"type": "Modal"`, in `forms` of the company.

## Many to many

In `entities`:

```json
"Deal Contact": {
  "pluralName": "Deal Contacts",
  "keys": { "UQ_DealContact": ["Deal", "Contact"] },
  "attributes": {
    "[merge()]": "[variables('audit')]",
    "Name": { "isPrimaryField": true, "type": "string" },
    "Deal": {
      "type": { "type": "lookup", "referenceType": "Deal", "required": true, "cascade": { "delete": "cascade" } }
    },
    "Contact": {
      "type": { "type": "lookup", "referenceType": "Contact", "required": true }
    }
  },
  "views": {
    "Contacts": { "columns": { "Contact": {}, "Contact/Email": { "displayName": "Mail" } } }
  }
}
```

Then put the list on the form of the deal with `forms` on the lookup `Deal`, as above.

## Values that may not occur twice, and an index

In the entity, beside `attributes`, with the keys of the attributes:

```json
"keys": {
  "UQ_VatNumber": ["VAT Number"],
  "IX_Name": { "columns": ["Name"], "unique": false }
}
```

The second only makes searching faster. Records without a value do not count. Before you add a unique key to a table with records, look for two with the same value.

## Views

In the entity:

```json
"views": {
  "All Deals": {
    "columns": { "Name": {}, "Company": {}, "Company/City": { "displayName": "City" }, "Stage": {}, "Value": {} }
  },
  "Open Deals": {
    "title": "Open deals",
    "filter": "stage ne 2 and stage ne 3",
    "paging": { "pageSize": 50 },
    "mobile": true,
    "columns": {
      "Name": {},
      "Stage": { "useAsCardSubtitle": true },
      "Value": {},
      "Closing Date": { "sorted": "ascending" }
    },
    "ribbon": { "delete": { "visible": false } }
  }
}
```

The order of the columns is the order on the screen. `mobile` makes each record a card where there is little room.

## A form with tabs

In `forms`:

```json
"Main Information": {
  "type": "Main",
  "layout": {
    "tabs": {
      "DEAL": {
        "title": "Deal",
        "columns": {
          "LEFT": { "sections": { "MAIN": { "title": "The deal" } } },
          "RIGHT": { "sections": { "PLAN": { "title": "Plan" } } }
        }
      },
      "NOTES": { "title": "Notes", "columns": { "ONE": { "sections": { "TEXT": {} } } } }
    }
  },
  "columns": {
    "Name": { "tab": "DEAL", "column": "LEFT", "section": "MAIN" },
    "Company": { "tab": "DEAL", "column": "LEFT", "section": "MAIN" },
    "Stage": { "tab": "DEAL", "column": "RIGHT", "section": "PLAN" },
    "Value": { "tab": "DEAL", "column": "RIGHT", "section": "PLAN" },
    "Notes": { "tab": "NOTES", "column": "ONE", "section": "TEXT", "rows": 10 }
  }
}
```

## Rules

On fields in `columns` of a form. A deal that is lost asks for a reason, and one that is won cannot change its company:

```json
"Reason": {
  "tab": "DEAL", "column": "RIGHT", "section": "PLAN",
  "visible": "@equal(formvalue('stage'), 3)",
  "required": true
},
"Company": {
  "tab": "DEAL", "column": "LEFT", "section": "MAIN",
  "readonly": "@equal(formvalue('stage'), 2)"
}
```

A warning, on the attribute:

```json
"Value": {
  "type": { "type": "decimal", "minimum": 0 },
  "validation": {
    "high": {
      "type": "warning",
      "isValid": "@lessOrEquals(formvalue('value'), 1000000)",
      "message": "A deal of @{formatNumber(formvalue('value'), 'N0')} is more than usual."
    }
  }
}
```

The functions are `formvalue`, `record`, `year`; `if`, `and`, `or`, `not`, `equal`, `greater`, `greaterOrEquals`, `less`, `lessOrEquals`; `add`, `sub`, `mul`, `div`, `min`, `max`; `concat`, `toLower`, `toUpper`, `trim`, `startsWith`, `endsWith`, `contains`, `replace`, `substring`, `formatNumber`; `length`, `empty`, `first`, `last`, `join`. All of them are on `https://docs.eavfw.com/manifest/rules.md`. A field without a value is `null`: `equal(formvalue('value'), null)`.

One of your own, or a check that stops the save, is code in the UI. See [screens.md](screens.md#a-function-for-rules-and-a-check-before-saving). `"scripts": { "preSave": "wonNeedsValue" }` on the form names the check.

## The menu

In the root of the manifest:

```json
"apps": {
  "DefaultApp": {
    "title": "Harbour CRM",
    "sitemap": {
      "groups": {
        "pipeline": { "title": "Pipeline", "locale": { "1030": { "title": "Salg" } } },
        "people": { "title": "Customers" }
      }
    }
  }
},
"dashboards": {
  "Today": {
    "displayName": "Today",
    "control": "SalesToday",
    "sitemap": { "app": "DefaultApp", "area": "Sales", "group": "pipeline", "order": 0 }
  }
}
```

`control` is a panel in the code of the UI. See [screens.md](screens.md#a-panel-or-a-dashboard).

An entity in two places, in the entity:

```json
"sitemap": {
  "all": { "app": "DefaultApp", "area": "Sales", "group": "pipeline", "order": 1 },
  "won": {
    "app": "DefaultApp", "area": "Sales", "group": "pipeline", "order": 2,
    "title": "Won deals", "viewName": "Won Deals"
  }
}
```

Give each area its own range of numbers: 1 to 9 for Sales, 10 to 19 for Service. `"roles": { "allowed": ["Seller"] }` on an entry shows it to those roles only.

## A command

In the `ribbon` of a view or a form:

```json
"ribbon": {
  "new": { "visible": false },
  "sendOffer": {
    "text": "Send offer",
    "workflow": "SendOffer",
    "roles": { "allowed": ["Seller"] },
    "iconProps": { "iconName": "run" }
  }
}
```

With `workflow` it runs a workflow on the server. Without it, the app must have a command with the same name in its code. Every kit has the icons `add`, `save`, `saveAndClose`, `delete`, `back`, `close`, `filter`, `entity`, `run` and `attach`.

## A wizard

In the entity. The last step makes the record with a workflow, `CreateDeal`:

```json
"wizards": {
  "NewDeal": {
    "title": "New deal",
    "triggers": { "START": { "ribbon": "NEW" } },
    "tabs": {
      "WHO": {
        "title": "Company",
        "columns": { "ONE": { "sections": { "MAIN": { "fields": { "Name": { "required": true }, "Company": {} } } } } }
      },
      "MONEY": {
        "title": "Value",
        "columns": { "ONE": { "sections": { "MAIN": { "fields": { "Value": {} } } } } },
        "actions": { "create": { "text": "Create deal", "workflow": "CreateDeal" } }
      }
    }
  }
}
```

- `"ribbon": "NEW"` opens it instead of an empty form. An object, such as `{ "iconProps": { "iconName": "add" } }`, gives a button of its own, with its text in `localization` under the name of the trigger.
- `visible` on a step leaves it out: `"@equal(formvalue('companyid'), null)"`.
- `onTransitionIn.workflow` on a step runs when it opens, and puts what it answers in the fields.
- The workflow gets `{ "trigger": "create", "values": { "name": …, "value": … } }`.

## Languages and messages

On an entity or an attribute, beside the names:

```json
"Phone": { "type": "string", "locale": { "1030": { "displayName": "Telefon" } } }
```

An entity has `displayName` and `pluralName` in `locale`, a tab `title`, a command `text`, and an option `displayName`.

In the root, words of the framework and messages with a code:

```json
"localization": {
  "SaveAndClose": { "value": "Save and close", "locale": { "1030": { "value": "Gem og luk" } } }
},
"errorMessages": {
  "1033": { "high-discount": "More than {0} per cent is unusual.", "err-duplicate-key": "There is one with this value already." },
  "1030": { "high-discount": "Mere end {0} procent er usædvanligt.", "err-duplicate-key": "Der er allerede en med den værdi." }
}
```

A warning uses it with `"messageCode": "high-discount", "messageArgs": [20]` in place of `message`. A plugin uses it with its `Code`.

## Shared attributes, and several files

In the root:

```json
"variables": {
  "address": {
    "Street": { "type": "string" },
    "Postal Code": { "type": { "type": "string", "maxLength": 10 } },
    "City": { "type": "string" }
  }
}
```

In `attributes` of each entity, before the others: `"[merge()]": "[variables('address')]"`. An object can have only one `[merge()]`. To take in two, put one in the other: `"[merge()]"` inside `address` with `variables('audit')`, or write the few attributes out.

A part of the manifest can be in its own file, `manifest.sales.json`, beside `manifest.json`. It has the same shape, such as `{ "entities": { … } }`, and can add to entities that are there. To show that a split changed nothing, keep a copy of `obj/manifest.g.json` from before and compare it with the new one, without looking at the order and at `moduleSource`.

## A base for two kinds

In `entities`. A lookup with `"referenceType": "Party"` can point at either:

```json
"Party": {
  "pluralName": "Parties",
  "abstract": true,
  "attributes": {
    "Name": { "type": "string", "isPrimaryField": true },
    "Customer Number": { "type": "string" }
  }
},
"Person": {
  "pluralName": "People",
  "TPT": "Party",
  "attributes": { "Mobile": { "type": "string" } }
}
```

Extend an entity in one step only.
