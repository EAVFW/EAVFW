# Development Workflow

## Working in the Monorepo

### Package Development

EAVFW packages **ship TypeScript source directly**. There is no build step.

Each package's `package.json` has:

```json
{
  "main": "./src/index.ts"
}
```

This means changes to any package are immediately available to consumers -- no compilation needed.

### Installing Dependencies

```bash
npm install --force --ignore-scripts
```

- `--force` goes on when two packages want different versions of a third
- `--ignore-scripts` skips post-install scripts that may fail in the monorepo context

### Try a change in an app

`npm run test` runs the tests of the packages, in a browser too. To see a change in a whole app, make one in `sandbox/` with the packages of this checkout. The skill `eavfw-scaffold-dev` in `.claude/skills` has the steps, for you and for a coding agent. This test does all of them, for an app called `TestCRM`:

```bash
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunSmokeTest
cd sandbox/TestCRM
aspire start
```

In an app you have already, link the packages it uses:

```bash
npm run link                                              # in the root of this repository
npm link @eavfw/core @eavfw/manifest @eavfw/ui-shadcn     # in the app
npm install --force                                       # in the app, to go back to the published ones
```

The links belong to the whole machine. When somebody else works on it too, use `npm pack`, as in the skill.

## Package Structure

Each package under `packages/` follows this layout:

```
packages/<name>/
  src/
    index.ts       -- Main export
    ...            -- Source files
  package.json     -- Package config (name: @eavfw/<name>)
  tsconfig.json    -- TypeScript config
```

### Adding a New @eavfw Package

1. Create the package directory:

   ```bash
   mkdir -p packages/my-package/src
   ```

2. Create `packages/my-package/package.json`:

   ```json
   {
     "name": "@eavfw/my-package",
     "version": "1.0.0",
     "main": "./src/index.ts",
     "types": "./src/index.ts",
     "publishConfig": {
       "access": "public"
     }
   }
   ```

3. Create `packages/my-package/src/index.ts`

4. Add link/publish/release scripts to root `package.json`:

   ```json
   {
     "scripts": {
       "link-my-package": "npm --workspace packages/my-package link",
       "publish-my-package": "npm --workspace packages/my-package publish --access public",
       "release-my-package": "npm run release --workspace packages/my-package"
     }
   }
   ```

5. The NPM Workspaces glob `"packages/*"` in the root `package.json` auto-discovers it.

## Git Submodules

External dependencies are tracked as git submodules:

```bash
# Initialize submodules (first time)
git submodule update --init --recursive

# Update submodules to latest
git submodule update --remote
```

Submodules:

- `external/eavframework/` -- .NET backend framework
- `external/eavfw-templates/` -- dotnet new templates

## Commit Conventions

Releases are automated via **semantic-release** with **conventional commits**.

```
feat: add new date picker control        --> minor version bump (1.1.0)
fix: correct form validation on blur     --> patch version bump (1.0.1)
```

A `BREAKING CHANGE:` footer in the commit body, with a type that is one of the above, gives a major version (2.0.0). `feat!:` alone is not read, and gives no release at all.

### Release Branches

| Branch  | Channel    | Version Format  |
| ------- | ---------- | --------------- |
| `main`  | stable     | `1.2.3`         |
| `dev`   | prerelease | `1.2.3-dev.1`   |
| `vnext` | prerelease | `1.2.3-vnext.1` |

Each package releases independently via `multi-semantic-release`.

## CI/CD Pipeline

GitHub Actions runs the types, the format, the lint and the tests of this repository on every pull request, in `code-quality.yml`. `testeavfw.yml` makes an app from the templates, links the packages here into it and builds it. That shows that a new app can use the packages.

## Useful Commands Reference

```bash
# Install deps
npm install --force --ignore-scripts

# Register all packages for npm link
npm run link

# Release all packages (CI only)
npm run release

# Publish all packages (CI only)
npm run publish

# Install dotnet templates from local source
dotnet new install ./external/eavfw-templates/templates/EAVFW/ --force
dotnet new install ./external/eavfw-templates/templates/EAVFW.NextJS/ --force
```
