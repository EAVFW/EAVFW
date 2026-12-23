import { createContext, useContext, useMemo } from 'react';
import type { ComponentType, PropsWithChildren } from 'react';
import type { ManifestDefinition } from '@eavfw/manifest';

import type { FieldProps, UiKit } from './kit';
import { EntityModel } from './model/EntityModel';
import type { FieldModel } from './model/types';
import { getTexts } from './texts';
import type { Texts } from './texts';

/** How records map to addresses. Keeps the router out of the core. */
export interface Navigation {
  listUrl: (entityName: string) => string;
  recordUrl: (entityName: string, recordId: string) => string;
  createUrl: (entityName: string, defaults?: Record<string, string>) => string;
  navigate: (url: string, options?: { replace?: boolean }) => void;
}

export interface CustomControlProps extends FieldProps<unknown> {
  field: FieldModel;
  values: Record<string, unknown>;
}

/** Controls named in the manifest, by name. */
export type ControlRegistry = Record<string, ComponentType<CustomControlProps>>;

interface EavContextValue {
  model: EntityModel;
  kit: UiKit;
  navigation: Navigation;
  controls: ControlRegistry;
  texts: Texts;
}

const EavContext = createContext<EavContextValue | null>(null);

export interface EavProviderProps {
  manifest: ManifestDefinition;
  kit: UiKit;
  navigation: Navigation;
  /** Windows LCID as used in the manifest, e.g. `1030`. */
  locale?: string;
  controls?: ControlRegistry;
}

const NO_CONTROLS: ControlRegistry = {};

export function EavProvider({
  manifest,
  kit,
  navigation,
  locale = '1033',
  controls = NO_CONTROLS,
  children,
}: PropsWithChildren<EavProviderProps>) {
  const model = useMemo(() => new EntityModel(manifest, locale), [manifest, locale]);
  const value = useMemo(
    () => ({ model, kit, navigation, controls, texts: getTexts(locale) }),
    [model, kit, navigation, controls, locale],
  );
  return <EavContext.Provider value={value}>{children}</EavContext.Provider>;
}

export function useEav(): EavContextValue {
  const value = useContext(EavContext);
  if (!value) throw new Error('Wrap the component in <EavProvider>');
  return value;
}
