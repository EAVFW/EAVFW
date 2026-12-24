import type { ComponentType, Context, ReactNode } from 'react';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';
import type { ICommandBarItemProps, IObjectWithKey, Selection } from '@fluentui/react';

/** What the adapter uses of `@eavfw/apps`. Its sources are not written for strict checks. */

export class ModelDrivenApp {
  constructor(manifest?: ManifestDefinition, locale?: string);
  readonly locale: string;
}

export const AppContext: Context<
  [{ model: ModelDrivenApp; isModelDrivenNavigationOpen: boolean }, { toggleNav: () => void }]
>;
export const AppInfoContext: Context<{ title: string } | undefined>;
export const AppNavigationContext: Context<
  | {
      currentAppName: string;
      currentAreaName: string;
      currentEntityName: string;
      currentRecordId: string;
    }
  | undefined
>;

type RibbonEventHandler = (...values: unknown[]) => void;

interface RibbonContextValue {
  canSave: boolean;
  skipRedirect: boolean;
  buttons: ICommandBarItemProps[];
  defaultRibbons: object;
  events: {
    on: (name: string, handler: RibbonEventHandler) => void;
    off: (name: string, handler: RibbonEventHandler) => void;
    emit: (name: string, ...values: unknown[]) => void;
  };
  saveCompleted: (saved: { entityName: string; id?: string }) => void;
  updateState: (state: { canSave?: boolean; skipRedirect?: boolean }) => void;
  addButton: (button: ICommandBarItemProps) => void;
  removeButton: (key: string) => void;
  /** Uses hooks, so it is called in every render. */
  registerButton: (button: ICommandBarItemProps, deps?: unknown[]) => void;
}

export const RibbonContext: Context<RibbonContextValue>;
export function useRibbon(): RibbonContextValue;
export function useAppInfo(): {
  title: string;
  currentAppName: string;
  currentAreaName: string;
  currentEntityName: string;
  currentRecordId: string;
};
export function useModelDrivenApp(): ModelDrivenApp;

/** Uses hooks. An array has the element first, then contexts to put around the page. */
type RenderRibbonButton = (props: { key: string }) => ReactNode | void;

export const RibbonButtons: Record<string, RenderRibbonButton>;
export function RegistereRibbonButton(name: string, render: RenderRibbonButton): unknown;

export const Controls: Record<string, ComponentType<Record<string, unknown>>>;
export function RegisterControl(
  name: string,
  control: ComponentType<Record<string, unknown>>,
): void;

export const ModelDrivenGridViewerSelectedContext: Context<{
  selectionDetails: string;
  setSelection: (selection: Selection<Partial<IRecord> & IObjectWithKey>) => void;
  selection: Selection<Partial<IRecord> & IObjectWithKey>;
}>;
