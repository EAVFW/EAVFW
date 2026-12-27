# EAVFW Architecture

## Overview

EAVFW (Entity-Attribute-Value Framework) is a full-stack framework for building model-driven business applications. Applications are defined by a **manifest** (JSON schema) that describes entities, attributes, forms, views, and business rules. The framework generates database schemas, C# types, and UI from this manifest.

## Ecosystem Components

### 1. Frontend Monorepo (this repo: `EAVFW/`)

A TypeScript monorepo using NPM Workspaces. All packages are published to NPM as `@eavfw/<name>`.

**Package dependency graph:**

```
manifest         -- Types of the manifest, and the calls to the API
  |
  core           -- Manifest, data, rules and words, without a look
    |
    +-- ui-shadcn    -- Kit with shadcn/ui. The template chooses it
    +-- ui-fluent    -- Kit with Fluent UI v9
    +-- apps-adapter -- Runs controls and commands written for apps

kit-contract, showcase, parity -- Tests and samples, never published
eslint-plugin    -- Rules for the frontend of an app
```

An app made from the template uses `core`, `manifest` and one kit. See ADR-0006.

Apps from earlier templates use these, and [can move](migrating.md) one step at a time:

```
apps             -- Pages, controls, views and the ribbon, on Fluent UI v8 and v9
  +-- next           -- Next.js layouts and pages (packages/nextjs on disk)
  +-- forms          -- Form state management
  +-- expressions    -- Expression parser for manifest expressions
  +-- hooks          -- React hooks
  +-- utils          -- Utility functions

codeeditor, query, task-management, rich-text-editor -- Standalone
```

**Key files:**

- `packages/core/src/EavProvider.tsx` -- What an app puts around its pages
- `packages/core/src/components/EavPage.tsx` -- What an address shows: a list, a record, a dashboard or a page of the app
- `packages/core/src/kit/` -- What a kit draws
- `packages/manifest/src/` -- Type definitions organized by domain
- `spec/1.0.0/spec.md` -- The EAVFW manifest specification

### 2. Backend Framework (`external/eavframework/`)

The .NET backend. Git submodule at `external/eavframework/`, published as NuGet packages.

**Key areas:**

- `src/` -- Core framework: EF Core integration, OData API, security model, plugin system
- `aspire/` -- `EAVFramework.Extensions.Aspire.Hosting` for .NET Aspire orchestration
- `generators/` -- Source generators that produce C# types from the manifest

**What the backend provides:**

- ASP.NET Core host that serves the Next.js frontend
- EF Core database context generated from manifest
- OData-compatible REST API for CRUD operations
- Plugin pipeline for business logic (pre/post operation hooks)
- Security model with role-based access control
- Source generators that turn `manifest.json` into C# classes and DB schemas

### 3. Template System (`external/eavfw-templates/`)

`dotnet new` templates for scaffolding new EAVFW projects. Git submodule at `external/eavfw-templates/`.

**Templates available:**

- `eavfw` -- Main template: C# solution, model, sign-in, AppHost and a test that signs in
- `eavfw-nextjs` -- The Next.js frontend, on `@eavfw/core` and a kit. `eavfw` adds it by itself
- `eavfw-ado` -- Azure DevOps CI/CD pipeline
- `EAVFW.Blazor` -- Blazor integration

## How the Pieces Connect

### Manifest-Driven Architecture

The central concept is the **manifest** (`manifest.json`). It defines:

- Entities (tables) and their attributes (columns)
- Forms (UI layout for editing records)
- Views (list/grid configurations)
- Ribbons (toolbar actions)
- Validation rules
- Security roles and permissions

**Flow:**

```
manifest.json
    |
    +-- Source Generator --> C# entity classes + EF Core DbContext
    |
    +-- SQL Migration Generator --> Database schema (CREATE TABLE, etc.)
    |
    +-- Frontend (runtime) --> React forms, views, navigation auto-generated from manifest
```

### Runtime Architecture

```
Browser
  |
  +-- React: @eavfw/core reads the manifest, and a kit draws it
  |
  +-- /api, with OData, and /.auth for sign-in
  |
ASP.NET Core Host
  |
  +-- The built frontend, in wwwroot
  +-- Sign-in: Microsoft, or a link in a mail
  +-- OData endpoints (CRUD)
  +-- Plugin pipeline (business logic)
  +-- EF Core --> SQL Server, PostgreSQL or SQLite
```

Next.js exports the frontend as files, and the ASP.NET Core host serves them. There is no Node server in production. The pages are few: `/entities/<entity>/` is a list, `/entities/<entity>/<id>/` a record and `/dashboards/<name>/` a dashboard. What is in them comes from the manifest, in the browser.

On a developer's machine, `aspire start` runs all of it, with a Microsoft tenant for test users. See [What Aspire starts](aspire-setup.md).

### Extension Points

**Frontend:**

- One `Extensions` object given to `EavProvider`: controls, commands, views, layouts and more, by the names the manifest uses (ADR-0012). In an app from the template it is in `src/extensions`
- Pages of the app's own, on the hooks of `@eavfw/core`

**Backend:**

- Plugin system: pre/post operation hooks on entity CRUD
- `RegisterFeature()` pattern for .NET services
- EF Core model customization
- Custom OData actions

## Technology Stack

| Layer              | Technology                                 |
| ------------------ | ------------------------------------------ |
| Frontend           | TypeScript 5.4, React 18, Next.js 14, SWR  |
| Look               | shadcn/ui or Fluent UI v9, in a kit        |
| Backend            | .NET 10, ASP.NET Core, EF Core             |
| Database           | SQL Server, PostgreSQL or SQLite           |
| Orchestration      | Aspire 17                                  |
| Package Management | NPM Workspaces (frontend), NuGet (backend) |
| Templates          | `dotnet new` template engine               |
| CI/CD              | GitHub Actions, semantic-release           |
