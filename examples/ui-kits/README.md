# Same app, two looks

The files behind `/preview/fluent/permission` and `/preview/shadcn/permission` in an app with
the earlier UI, `@eavfw/apps`. An app made from the template has the new UI already.

1. Install `@eavfw/core`, `@eavfw/ui-fluent`, `@eavfw/ui-shadcn`, `tailwindcss@3` and `autoprefixer`.
2. Add the three packages to `transpilePackages` in `next.config.js`, so that Next compiles them.
3. Copy `Preview.tsx` and `nextNavigation.ts` to `src/components`, `pages/` to `src/pages`, and the
   two config files to the app's root. Import `@eavfw/ui-shadcn/styles.css` in `_app.tsx`.
4. In `Preview.tsx`, give `FluentRoot` the themes the app registers, and set the logo and app name.

## How it fits together

- **One page for every address.** `[[...path]].tsx` hands the address to `EavPage`, and keeps the
  frame, the navigation and what a page has said about unsaved changes while the user moves around.
  The template's `_app.tsx` makes a new page when the values in the route change; a catch-all route
  does not trigger that.
- **`nextNavigation.ts` is the only code that knows the router.** Core asks before unsaved changes
  are lost when the user follows a link in the frame or a list, uses a command, or presses the
  browser's Back or Forward. A `next/link` of your own is not asked about; use
  `useEav().navigation.navigate` for it.
- **A look is a kit, a root and a preset.** `classicPreset` has the habits of `@eavfw/apps`,
  `modernPreset` the new ones. Any preset goes with any kit.

## Checks

The `*.browser.test.ts` files run the navigation and a page with two areas on Next's own router, in
this repository's test run. `journey.mjs` runs one browser journey against either look in a running
app. It needs `playwright-core` and, when the app asks for it, a signed-in `state.json`:
`node journey.mjs http://localhost:5100/preview/shadcn shadcn`.

To try the packages of a checkout, run `npm run link` in the checkout and
`npm link @eavfw/core @eavfw/ui-fluent @eavfw/ui-shadcn` in the app. A linked package finds its own
`node_modules` first, so give Next one copy of `react`, `react-dom`, `swr` and
`@fluentui/react-components`, with `config.resolve.alias` in `next.config.js`. `useOneOfEach` in the
`next.config.js` of an app from the template does it.
