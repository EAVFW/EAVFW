# The website

The documentation of EAVFW: a front page and the pages in `src/content/docs`. It is made with
[Astro](https://astro.build) and [Starlight](https://starlight.astro.build). It is not a package and
is not published with them.

```bash
npm ci --force --ignore-scripts      # in the root, for the apps in the frames
cd website
npm ci
npm run demos                        # builds those apps into public/
npm run dev
npm run build && npm run check       # the site, and then its links
```

`SITE_URL` and `SITE_BASE` say where it is hosted.

## Writing a page

- Put the file in `src/content/docs/<folder>/`, and its name in `sidebar.mjs`.
- Write to the reader: what they want to do, then how. Short sentences, plain words. Use the words of
  the framework: entity, attribute, manifest, view, form, control, ribbon, area, app.
- `<LiveApp manifest={…} title="…" address="#/deal" />` shows the app a manifest makes. The manifest
  is a JSON file in `src/examples`, and is as short as one a person writes.
  `packages/playground/src/completeManifest.ts` fills in the rest.
- `<Sample file="Name.tsx" from="…" before="…" />` shows code from a file that is type-checked. Put
  new ones in `src/examples`. Do not write TypeScript of more than a few lines in a page.
- Every statement about the framework must be true of the code in this repository. Look it up.
