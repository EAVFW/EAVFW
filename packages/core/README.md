# @eavfw/core

The manifest-driven part of EAVFW without any appearance. Choose a look by passing a UI kit:

```tsx
import { AppShell, EavProvider, RecordForm, RecordList } from '@eavfw/core';
import { KitRoot, shadcnKit } from '@eavfw/ui-shadcn';

<KitRoot>
  <EavProvider manifest={manifest} kit={shadcnKit} navigation={navigation} locale="1030">
    <AppShell appName="DefaultApp" currentEntity="permission">
      <RecordList entityName="permission" />
    </AppShell>
  </EavProvider>
</KitRoot>;
```

Swap in `fluentKit` from `@eavfw/ui-fluent` (inside a `FluentProvider`) and nothing else changes.
To build your own look, implement `UiKit` from `src/kit.ts`. To change one component, spread a kit:
`{ ...shadcnKit, Table: MyTable }`.

`@eavfw/ui-shadcn` needs Tailwind 3 with `@eavfw/ui-shadcn/tailwind-preset.cjs`, the kit's
`src/**/*.{ts,tsx}` in `content`, and `@eavfw/ui-shadcn/styles.css` imported once. Its styles only apply
inside `KitRoot`, so it can share an app with Fluent pages.

The API address and request setup come from `@eavfw/manifest`, which `EAVApp` configures today.
A complete setup is in `examples/ui-kits`.
