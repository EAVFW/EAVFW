---
name: eavfw-scaffold-dev
description: Make an EAVFW app from a clone of the EAVFW repository, with the framework, the templates and the npm packages of that clone. Use to try a change of the framework itself before it is published.
user_invocable: true
---

# Try a change of the framework in a new app

The app goes in `sandbox/<Namespace>` of the EAVFW repository, and uses the code of the clone instead of what is published:

| Your change is in                                            | How the app gets it                                                                |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `external/eavfw-templates`                                   | You install the templates from there                                               |
| `external/eavframework`, also what starts an app with Aspire | Project references, from `--useLocalReferences`                                    |
| `external/EAVFW.Extensions.*`                                | Project references, that you write in [step 3](#3-use-the-extensions-of-the-clone) |
| `packages/*`                                                 | Packed, and installed in the app                                                   |

## The short way

A test does all of it for an app called `TestCRM`, but step 3:

```bash
dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunSmokeTest
```

It makes `sandbox/TestCRM` from nothing and builds it. Go on in that folder with `aspire start`. Set `EAVFW_TEST_DATA_SOURCE` to `postgresql` or `sqlserver` for another database than SQLite. The test throws away the folder that was there.

Follow the steps below when you want other names or options.

## Before you begin

- `git submodule update --init --recursive`. A build says which folder in `external` is missing.
- `npm install --force --ignore-scripts` in the root of the repository.
- Docker must be running. You need .NET SDK 10, Node.js 20 and the Aspire CLI 17.

## 1. Install the templates of the clone

```bash
dotnet new install ./external/eavfw-templates/templates/EAVFW --force
dotnet new install ./external/eavfw-templates/templates/EAVFW.NextJS --force
```

They take the place of the published ones on this machine. `dotnet new uninstall` with the same path takes them away again.

## 2. Make the app

```bash
mkdir -p sandbox/Crm && cd sandbox/Crm

dotnet new eavfw \
  --namespace Crm --appName Portal \
  --databaseName crm --dataSource sqlite \
  --useLocalReferences --skipGitCommit \
  --allow-scripts yes
```

- `--useLocalReferences` sets `UseEAVFromNuget` to `false` in `Directory.Build.props`. The paths there fit a folder in `sandbox`.
- `--skipGitCommit`, since the folder is inside a repository. `dotnet eavfw new-version` needs a commit, so run `git init` and commit in the app if you want to try it.
- [The templates](https://docs.eavfw.com/reference/template/) has the other options. Choose the database, the sign-in and the UI that your change is about.

## 3. Use the extensions of the clone

Skip this when you did not change an extension. `src/Crm.Models/Crm.Models.csproj` names them as packages. Put a condition on that group, and add one with projects. Keep the versions you find there:

```xml
<ItemGroup Condition="$(RemoteEAVFramework) == 'false'">
  <ProjectReference Include="$(LocalExternalpath)\EAVFW.Extensions.SecurityModel\src\EAVFW.Extensions.SecurityModel\EAVFW.Extensions.SecurityModel.csproj" />
  <ProjectReference Include="$(LocalExternalpath)\EAVFW.Extensions.Documents\src\EAVFW.Extensions.Documents\EAVFW.Extensions.Documents.csproj" />
  <ProjectReference Include="$(LocalExternalpath)\EAVFW.Extensions.Configuration\src\EAVFW.Extensions.Configuration\EAVFW.Extensions.Configuration.csproj" />
</ItemGroup>
<ItemGroup Condition="$(RemoteEAVFramework) != 'false'">
  <!-- the lines with PackageReference that were there -->
</ItemGroup>
```

Then run `dotnet eavfw generate`, since an extension also brings entities.

## 4. Use the npm packages of the clone

Pack those the portal has, here `@eavfw/core`, `@eavfw/manifest` and the kit. Run it in the root of the repository:

```bash
mkdir -p sandbox/Crm/npm-packages
npm pack --ignore-scripts --pack-destination sandbox/Crm/npm-packages \
  -w @eavfw/core -w @eavfw/manifest -w @eavfw/ui-shadcn
```

In `apps/Crm.Portal/package.json`, write the file in the place of the version: `"@eavfw/core": "file:../../npm-packages/eavfw-core-1.0.0.tgz"`, with the name that `npm pack` printed.

After a change in a package, pack it again and run `npm install --force <the file> -w apps/Crm.Portal` in the app.

`npm link` works too, and then a change shows at once: `npm run link` in the root of the repository, and `npm link @eavfw/core @eavfw/manifest @eavfw/ui-shadcn` in the app. The links belong to the whole machine, so do not use them when somebody else also works on it.

## 5. Build and start

```bash
dotnet build Crm.sln
aspire start
aspire wait crm-portal --status up --timeout 600
```

Sign in with Microsoft as `dev@example.test`. The skill `eavfw` has the rest: `references/start-and-check.md` for what to look at, and `references/errors.md` when something fails.

Two apps cannot run at the same time with the same ports. `README.md` in the app says which lines to change.

## After a change

| You changed                                  | Do                                   |
| -------------------------------------------- | ------------------------------------ |
| `packages/*`                                 | Pack and install, as in step 4       |
| `external/eavframework/src`, or an extension | `aspire resource crm-portal rebuild` |
| `external/eavframework/aspire`, or the model | `aspire stop`, and `aspire start`    |
| `external/eavfw-templates`                   | Make the app again, from step 1      |

## Test it

The app has a test that starts everything, signs in with Microsoft in a browser and saves a record. Stop the app first:

```bash
aspire stop
dotnet test tests/Crm.AppHost.Tests
```

The pictures are in `screenshots`. For `TestCRM`, `dotnet test tests/ScaffoldIntegrationTests --filter ScaffoldAndRunFullE2E` in the root of the repository makes the app and runs that test.
