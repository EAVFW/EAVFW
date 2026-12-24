# @eavfw/core

The manifest-driven part of EAVFW without any appearance. Choose a look by passing a UI kit:

```tsx
import { classicPreset, EavPage, EavProvider } from '@eavfw/core';
import { KitRoot, shadcnKit } from '@eavfw/ui-shadcn';

<KitRoot>
  <EavProvider
    manifest={manifest}
    kit={shadcnKit}
    preset={classicPreset}
    navigation={navigation}
    appName="DefaultApp"
    user={user}
    locale="1030"
  >
    <EavPage entityName="permission" />
  </EavProvider>
</KitRoot>;
```

Swap in `fluentKit` from `@eavfw/ui-fluent` (inside `FluentRoot`) and nothing else changes.
The logo is `/logo.png` unless `logo` names another; `null` is for none.

`EavPage` is the frame with a list in it, or a record when it gets a `recordId`. Mount it and the
provider once and give them the address. A page of your own goes in `AppFrame` and hands its
commands and header to the frame with `usePageContent`.

To build your own look, implement `UiKit` from `@eavfw/core/kit`, the only entry a kit may import.
It also has what every kit needs: table rows and headers by mouse and keyboard, tab stops, a
toolbar's arrow keys and which of its commands fit, links, field attributes and date input. To
change one component, spread a kit: `{ ...shadcnKit, Table: MyTable }`.

A preset holds the eleven choices about behaviour that are not a matter of appearance.

`@eavfw/ui-shadcn` needs Tailwind 3 with `@eavfw/ui-shadcn/tailwind-preset.cjs`, the kit's
`src/**/*.{ts,tsx}` in `content`, and `@eavfw/ui-shadcn/styles.css` imported once. Its styles only apply
inside `KitRoot`, so it can share an app with Fluent pages.

The API address and request setup come from `@eavfw/manifest`, which `EAVApp` configures today.
A complete setup is in `examples/ui-kits`.
