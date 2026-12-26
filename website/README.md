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
npm run build && npm run check       # the site, and then its links and prompts
```

`npm run build` removes the folder `.astro`, which a running `npm run dev` also uses. Save `astro.config.mjs` afterwards, and
the dev server reads the pages again.

`SITE_URL` is the address of the site, such as `https://example.test`. Set it in the build that is
published: without it there is no `sitemap-index.xml`, and `robots.txt` does not name one.
`SITE_BASE` is the path below the address, when the site is not at the top of it.

Run `npm run demos` again after a change in `packages/playground` or in the packages it draws with.

## The banner

The line at the top of every page, also the front page, is the text `BANNER` in `banner.mjs`. With an
empty text there is no banner. A page can have one of its own: write `banner` in its frontmatter.

## On the day of the release

1. Publish the packages, on npm and on NuGet, and try the commands of the quick start with them.
2. Put the code on `main`. Pages link to files there.
3. Remove the banner. No page speaks of the time before the release.
4. Build with `SITE_URL`, run `npm run check`, and see that `sitemap-index.xml` and `robots.txt` are in
   `dist`.
5. Open the links that leave the site. None may give 404. `npm run check` only follows those inside it.

## Writing a page

- Put the file in `src/content/docs/<folder>/`, and its name in `sidebar.mjs`.
- Write to the reader: what they want to do, then how. Short sentences, plain words. Use the words of
  the framework: entity, attribute, manifest, view, form, control, ribbon, area, app.
- `<LiveApp manifest={…} title="…" address="#/deal" />` shows the app a manifest makes. The manifest
  is a JSON file in `src/examples`, and is as short as one a person writes.
  `packages/playground/src/completeManifest.ts` fills in the rest.
- `<Picture src={…} alt="…" marks={[[x, y]]}>` shows a screenshot with numbers on it, and the list that explains them.
  `x` and `y` are percent of the width and the height.
- `<Prompt id="add-entity">What the reader should see.</Prompt>` shows a prompt to copy to a coding agent. The text is in
  `.claude/skills/eavfw/prompts/add-entity.md`, and `page` in that file is the page that shows it. Put it below one or two
  sentences about the task, and the steps after it, under **By hand.** Every step a person does by hand has a prompt. Add
  `open` only where the reader has no app yet, for links that open an agent with the prompt.
- `<Sample file="Name.tsx" from="…" before="…" />` shows code from a file that is type-checked. Put
  new ones in `src/examples`. Do not write TypeScript of more than a few lines in a page.
- Every statement about the framework must be true of the code in this repository. Look it up.
