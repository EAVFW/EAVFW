# EAVFW

![npm](https://img.shields.io/npm/v/@eavfw/apps?label=%40eavfw%2Fapps)

This repository contains the specification of the EAVFW Manifest.

With the specification the following are distributed:

- type definitions for typescript development is distributed on NPM.
- JSON Schema for the json file

## Documentation

- `docs/architecture.md`: the packages and how they connect
- `packages/core/README.md`: the UI that takes its look from a kit
- `docs/migrating.md`: how an app on `@eavfw/apps` moves to it
- `examples/ui-kits` and `examples/own-ui`: an app in two looks, and a page with a look of its own

## How to link and use EAV Locally

Clone this project locally
From EAV cloned project locally run:

```
npm run link
```

then from target project run

```
npm link @eavfw/apps @eavfw/next @eavfw/expressions @eavfw/manifest @eavfw/hooks @eavfw/forms @eavfw/utils
```

often shorthanded in package.json

```
npm run linkEAV
```
