# Scaffolding a new EAVFW project

The documentation of EAVFW has the steps, and they are kept up to date there:

| To                                              | Read                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| make an app, start it and sign in               | [Quick start](../website/src/content/docs/start/quick-start.mdx)            |
| see what is in the folders                      | [A tour of the project](../website/src/content/docs/start/project-tour.mdx) |
| add an entity                                   | [Your first change](../website/src/content/docs/start/first-change.mdx)     |
| choose another database, or leave something out | [The templates](../website/src/content/docs/reference/template.mdx)         |
| know what the AppHost starts                    | [Aspire](../website/src/content/docs/server/aspire.mdx)                     |
| sign in, and add test users                     | [Sign in](../website/src/content/docs/server/sign-in.mdx)                   |
| change the look, or add a page                  | [Ready-made UI](../website/src/content/docs/ui/ready-made-ui.mdx)           |

This page has what only matters when you work on EAVFW itself.

## Use the templates from a checkout

In the root of this repository, with the submodules:

```bash
git submodule update --init external/eavfw-templates
dotnet new install ./external/eavfw-templates/templates/EAVFW/ --force
dotnet new install ./external/eavfw-templates/templates/EAVFW.NextJS/ --force
```

`--force` also replaces the ones you installed before. An uninstall takes the same folder:

```bash
dotnet new uninstall ./external/eavfw-templates/templates/EAVFW/
```

## Make a project to test with

Make it in `sandbox/`, which Git ignores. You need .NET SDK 10, Node.js 20, the [Aspire CLI](https://aspire.dev/get-started/install-cli/) and
Docker. The Microsoft tenant you sign in with, the mail server, PostgreSQL and SQL Server are containers.

```bash
mkdir -p sandbox/MyProject
cd sandbox/MyProject
dotnet new eavfw \
  --namespace MyProject --appName Portal \
  --databaseName myproject --dataSource sqlite \
  --skipGitCommit --allow-scripts yes
```

The first administrator is `Dev Example` with the address `dev@example.test`, unless you give
`--yourUserName` and `--yourUserEmail`. The other options that matter most here:

| Option                 | Default     | What it does                                                                       |
| ---------------------- | ----------- | ---------------------------------------------------------------------------------- |
| `--dataSource`         | `sqlserver` | `sqlserver`, `postgresql` or `sqlite`                                              |
| `--ui`                 | `shadcn`    | The look of the app: `shadcn` or `fluent`                                          |
| `--signIn`             | `microsoft` | `microsoft`, or `mail` for a link in a mail                                        |
| `--schemaName`         | `dbo`       | The schema of the tables                                                           |
| `--targetFramework`    | `net10.0`   | The .NET version of the projects                                                   |
| `--dotnetSDK`          | `10.0.100`  | The SDK in `global.json`                                                           |
| `--skipPortal`         | `false`     | Leaves out the frontend, so you can add it yourself with `dotnet new eavfw-nextjs` |
| `--useLocalReferences` | `false`     | Refers to the framework and the extensions in `external/` in place of NuGet        |

The skill `eavfw-scaffold-dev` goes through a project with local references.

## Start it

```bash
dotnet eavfw generate
aspire start
```

It writes a link to the dashboard, which has everything else. The app is at http://localhost:5100, and `aspire stop`
stops it. Run `dotnet eavfw generate` before the first start, and after each change of `manifest.json`. The frontend and the C# classes are made from
the file it writes, `src/MyProject.Models/obj/manifest.g.json`.

## Make an app with packages that are not published

This is the quick start with packages you build yourself, to try a release before it is out. Put four repositories side by side in an empty folder:

```bash
git clone https://github.com/EAVFW/EAVFramework.git
git clone https://github.com/EAVFW/EAVFW.Extensions.Manifest.ManifestEnricherTool.git
git clone https://github.com/EAVFW/EAVFW.Extensions.EasyAuth.MicrosoftEntraId.git
git clone https://github.com/EAVFW/EAVFW.Templates.git
```

In the same folder, make the packages:

```bash
dotnet new nugetconfig
mkdir packages
dotnet nuget add source ./packages --name eavfw --configfile nuget.config

dotnet pack EAVFramework/EAVFramework.sln -p:PackageVersion=5.2.0 -o packages
dotnet pack EAVFW.Extensions.Manifest.ManifestEnricherTool/src/EAVFW.Extensions.Manifest.ManifestEnricherTool \
  -p:PackageVersion=4.2.0 -o packages
dotnet pack EAVFW.Extensions.Manifest.ManifestEnricherTool/src/EAVFW.Cli -p:PackageVersion=4.2.0 -o packages
dotnet pack EAVFW.Extensions.EasyAuth.MicrosoftEntraId/src/EAVFW.Extensions.EasyAuth.MicrosoftEntraId \
  -p:PackageVersion=2.1.0 -o packages
```

This takes a few minutes and prints many warnings. It went well when `packages` holds `EAVFramework.5.2.0.nupkg`, `EAVFW.Extensions.Manifest.ManifestEnricherTool.4.2.0.nupkg`, `eavfw.4.2.0.nupkg` and
`EAVFW.Extensions.EasyAuth.MicrosoftEntraId.2.1.0.nupkg`. Keep the order: the last one needs the first.

If it stops with `NU1100` and `PackageSourceMapping is enabled`, a `nuget.config` in a folder above this one limits the sources. Add `<packageSourceMapping><clear /></packageSourceMapping>` before `</configuration>` in the new `nuget.config`, and run the commands again.

Install the templates from their folders. This takes the place of the first step in the quick start:

```bash
dotnet new install EAVFW.Templates/templates/EAVFW EAVFW.Templates/templates/EAVFW.NextJS
```

Then follow the quick start from the second step, and make `my-crm` in this folder, so that it finds `nuget.config`. Before
the first `aspire start`, link the npm packages as below.

## Use the npm packages from this repository

Link them, and the app is built from the source in `packages`:

```bash
npm install --force --ignore-scripts    # in the root of this repository
npm run link

npm run eavfw-link                      # in the root of the project
```

The links stay when `aspire start` installs the other npm packages. To go back, delete `node_modules` in the project.

## When it does not work

- **C# types are missing.** Run `dotnet eavfw generate`, and build again.
- **A build says that `manifest.g.json` has now been generated.** Build once more.
- **`Cannot find module '@eavfw/…'`.** Run `npm install` in the root of the project. If npm answers
  `ERESOLVE`, run `npm install --force`.
- **A resource waits.** In the dashboard, open the log of the first one that is not finished.
