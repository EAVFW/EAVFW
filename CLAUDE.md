# CLAUDE.md

All project instructions, coding standards, and agent guidelines are in @AGENTS.md.

## Make an app in this repository

**This is the repository where EAVFW is developed.** An app you make here must use the code of this checkout:

- Scaffold into `sandbox/{Namespace}` (not the repo root)
- Use local project references (`UseEAVFromNuget=false`) so changes to `external/eavframework/`, `external/EAVFW.Extensions.*`, and `packages/` are tested directly
- Follow the skill `eavfw-scaffold-dev`, which has every step. The skill `eavfw` is for work inside an app
- Start the app with `aspire start`. See "Aspire Operations" in AGENTS.md
- Verify with the test in the app, which signs in with Microsoft and saves a record: `aspire stop`, then `dotnet test tests/{Namespace}.AppHost.Tests`

## DevContainer

The development container has Node 20, .NET 8 and 10, the Aspire CLI, Playwright, Docker-in-Docker, and a firewall that lets out only the domains in `.devcontainer/init-firewall.sh`. AI agents can edit that file to add domains but cannot apply the change: a human must rebuild the container.

## Technical Details

- **TypeScript 5.4.2**, strict mode, ES modules (`"type": "module"`)
- **Target**: ES2015, **Module**: ESNext, **JSX**: preserve
- **UI**: `@eavfw/core` has no UI library. Its kits use shadcn/ui or Fluent UI v9. `@eavfw/apps`, for apps from earlier templates, uses Fluent UI v8/v9 and React JSON Schema Form (RJSF)
- **Peer dependencies** are used extensively — the app provides React 18 and `swr`, and for `@eavfw/apps` also Next.js 14, Fluent UI and RJSF
- **An app made from the template** has .NET 10, Aspire 17, Next.js 14, `@eavfw/core` and a kit. Its versions are in `global.json`, `Directory.Build.props`, `package.json` and `.config/dotnet-tools.json`

## CI/CD

- `code-quality.yml` runs on Linux with Node 20: types, format, lint and tests
- `testeavfw.yml` runs on Windows with .NET 10 and Node 20: it makes an app from the published template, links the packages here into it and runs `npm run build`
- `website.yml` builds the documentation and checks its links
- `release.yml` publishes the packages with semantic-release

## Aspire Dual ProjectReference Pattern

When an Aspire AppHost needs both an assembly reference (for `using Namespace.Models;`) and Aspire metadata type generation (`Projects.Namespace_Models`), use **two** `<ProjectReference>` entries:

```xml
<ProjectReference IsAspireProjectResource="false" Include="..." /> <!-- assembly ref -->
<ProjectReference Include="..." /> <!-- Aspire metadata type -->
```
