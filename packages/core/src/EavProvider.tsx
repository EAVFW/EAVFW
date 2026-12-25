import { createContext, useContext, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { ManifestDefinition } from '@eavfw/manifest';

import type { Extensions } from './extensions';
import { IconsContext } from './icons';
import type { UiKit } from './kit';
import { withManifestWords } from './model/commands';
import { EntityModel } from './model/EntityModel';
import type { Navigation } from './navigation';
import type { Preset } from './preset';
import { createSession } from './session';
import type { Session } from './session';
import { getTexts } from './texts';
import type { Texts } from './texts';

/** `readUser` makes it from the answer of `/.auth/me`. */
export interface EavUser {
  /** As lookups at users have it, e.g. for a list of the user's own records. */
  id?: string;
  name: string;
  fullName?: string;
  email: string | null;
  roles: string[];
}

export interface EavProviderProps {
  /** `readManifest` gives one from JSON this type. */
  manifest: ManifestDefinition;
  /** Draws the components of core. Leave out when the app draws everything itself. */
  kit?: UiKit;
  preset: Preset;
  navigation: Navigation;
  /** Key of the app in the manifest. */
  appName: string;
  /** The area in the address. Leave out when it has none; the app then stays where it is. */
  area?: string;
  /** Null when nobody is signed in. Undefined until that is known; the pages then wait. */
  user: EavUser | null | undefined;
  /** Leave out for `/logo.png`. Null for none. */
  logo?: { src: string; alt: string } | null;
  /** Windows LCID as used in the manifest, e.g. `1030`. */
  locale?: string;
  /** What the app adds, by the name the manifest uses. Make the object once, outside a component. */
  extensions?: Extensions;
  /**
   * An entity with help for the fields. It has `entity` and `name` for the logical names of an
   * entity and an attribute, a `locale` like the one here, and the `description`.
   */
  descriptionEntity?: string | null;
}

interface EavContextValue extends Required<
  Omit<EavProviderProps, 'manifest' | 'locale' | 'area' | 'user'>
> {
  user: EavUser | null;
  model: EntityModel;
  area: string | null;
  texts: Texts;
  /** Stays the same object, so using it does not render a component again. */
  session: Session;
}

const EavContext = createContext<EavContextValue | null>(null);

const NO_EXTENSIONS: Extensions = {};

const NO_KIT = new Proxy({} as UiKit, {
  get: (_, part) => {
    throw new Error(
      `Give <EavProvider> a kit to use components from @eavfw/core. "${String(part)}" is a part of it.`,
    );
  },
});

const DEFAULT_LOGO = { src: '/logo.png', alt: 'Logo' };

/** Mount once, above the frame and the pages, so the session survives navigation. */
export function EavProvider(props: PropsWithChildren<EavProviderProps>) {
  const { manifest, kit = NO_KIT, preset, navigation, appName, children } = props;
  const { user = null } = props;
  const { area = null, locale = '1033', logo = DEFAULT_LOGO } = props;
  const { extensions = NO_EXTENSIONS, descriptionEntity = null } = props;
  const [session] = useState(createSession);
  const model = useMemo(() => new EntityModel(manifest, locale), [manifest, locale]);
  const texts = useMemo(
    () => withManifestWords(getTexts(locale, preset.commandWords), model),
    [locale, preset, model],
  );
  const value = useMemo(
    () => ({
      model,
      kit,
      preset,
      navigation,
      appName,
      area,
      user,
      logo,
      extensions,
      descriptionEntity,
      texts,
      session,
    }),
    [
      model,
      kit,
      preset,
      navigation,
      appName,
      area,
      user,
      logo,
      extensions,
      descriptionEntity,
      texts,
      session,
    ],
  );
  const isUserKnown = props.user !== undefined;
  return (
    <EavContext.Provider value={value}>
      <IconsContext.Provider value={extensions.icons ?? null}>
        {isUserKnown ? children : props.kit && <kit.Loading label={texts.loading} shape="form" />}
      </IconsContext.Provider>
    </EavContext.Provider>
  );
}

export function useEav(): EavContextValue {
  const value = useContext(EavContext);
  if (!value) throw new Error('Wrap the component in <EavProvider>');
  return value;
}
