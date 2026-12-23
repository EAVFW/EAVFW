# Same app, two looks

The files behind `/preview/fluent/permission` and `/preview/shadcn/permission` in an app made from
the EAVFW template.

1. Install `@eavfw/core`, `@eavfw/ui-fluent`, `@eavfw/ui-shadcn`, `tailwindcss@3` and `autoprefixer`.
2. Add the three packages to `NEXT_TRANSPILE_MODULES` in `.env`.
3. Copy `Preview.tsx` to `src/components`, `pages/` to `src/pages`, and the two config files to the
   app's root. Import `@eavfw/ui-shadcn/styles.css` in `_app.tsx`.

`journey.mjs` runs one browser journey against either look: list, search, create, required fields,
save, reload, edit, related list, lookup and mobile width. It needs `playwright-core` and a signed-in
`state.json`: `node journey.mjs http://localhost:5100 shadcn`.

While developing against a checkout through `EAVFW_PACKAGES`, do not run `npm install` in the
checkout: its `node_modules` would win over the app's and load a second copy of Fluent.
