import type { ComponentType, Context, ReactElement, ReactNode } from 'react';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';
import type {
  ICommandBarItemProps,
  IObjectWithKey,
  IProgressIndicatorProps,
  Selection,
} from '@fluentui/react';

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

type RibbonButton = ICommandBarItemProps & {
  visible?: boolean;
  /** Actions for the form, as in a manifest. */
  workflow?: object;
};

interface RibbonContextValue {
  canSave: boolean;
  skipRedirect: boolean;
  buttons: RibbonButton[];
  defaultRibbons: object;
  events: {
    on: (name: string, handler: RibbonEventHandler) => void;
    off: (name: string, handler: RibbonEventHandler) => void;
    emit: (name: string, ...values: unknown[]) => void;
  };
  saveCompleted: (saved: { entityName: string; id?: string }) => void;
  updateState: (state: { canSave?: boolean; skipRedirect?: boolean }) => void;
  addButton: (button: RibbonButton) => void;
  removeButton: (key: string) => void;
  /** Uses hooks, so it is called in every render. */
  registerButton: (button: RibbonButton, deps?: unknown[]) => void;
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
type RenderRibbonButton = (props: { key: string }) => ReactNode;

export const RibbonButtons: Record<string, RenderRibbonButton>;
export function RegistereRibbonButton(name: string, render: RenderRibbonButton): unknown;

export const Controls: Record<string, ComponentType<Record<string, unknown>>>;
export function RegisterControl(
  name: string,
  control: ComponentType<Record<string, unknown>>,
): void;

export const Views: Record<string, ComponentType<Record<string, unknown>>>;
export function RegistereView(name: string, view: ComponentType<Record<string, unknown>>): void;

export const ModelDrivenGridViewerSelectedContext: Context<{
  selectionDetails: string;
  setSelection: (selection: Selection<Partial<IRecord> & IObjectWithKey>) => void;
  selection: Selection<Partial<IRecord> & IObjectWithKey>;
}>;

export const ModelDrivenViewContextProvider: ComponentType<{
  mutate: () => void;
  children: ReactNode;
}>;
export function useModelDrivenViewContext(): { mutate: () => void };
export function useSelectionContext(): ContextValue<typeof ModelDrivenGridViewerSelectedContext>;

interface FormDataContextValue {
  mutate: () => void;
  record?: IRecord;
  isLoading: boolean;
  onChangeCallback: (values: Record<string, unknown>, context?: { onCommit?: () => void }) => void;
  /** Gives a function that takes it away again. */
  addExpand: (expand: string) => () => void;
  extraErrors?: object;
}

export const FormDataContext: Context<FormDataContextValue>;
export function useFormChangeHandlerProvider(): FormDataContextValue;

type RenderMessage = (props?: Record<string, unknown>) => ReactElement;

export const MessagesContext: Context<{
  messages: Record<string, RenderMessage>;
  addMessage: (key: string, render: RenderMessage) => void;
  removeMessage: (key: string) => void;
}>;
export function useMessageContext(): ContextValue<typeof MessagesContext>;

export const ProgressBarContext: Context<{
  progressBarProps: IProgressIndicatorProps;
  showIndeterminateProgressIndicator: () => void;
  showDefaultProgressIndicator: (progress: number) => void;
  setProgressBarProps: (props: IProgressIndicatorProps) => void;
  hideProgressBar: () => void;
}>;
export function useProgressBarContext(): ContextValue<typeof ProgressBarContext>;

type ContextValue<Of> = Of extends Context<infer Value> ? Value : never;

export interface WorkFlowDialogProps {
  ribbonkey: string;
  text?: string;
  title?: string;
  iconProps?: { iconName?: string };
  workflow?: string;
  /** Uses hooks. */
  disabledHook?: () => boolean;
}
export function WorkFlowDialog(props: WorkFlowDialogProps): ReactElement;
export function RegisterWorkflowRibbonButton(
  name: string,
  props?: Omit<WorkFlowDialogProps, 'ribbonkey'>,
): void;
