import type { ComponentType, Context, ReactNode } from 'react';
import type { EntityDefinition, IRecord, ManifestDefinition } from '@eavfw/manifest';
import type { NextRouter } from 'next/router';

/** What the scenarios use of `@eavfw/apps`. Its sources are not written for strict checks. */

interface Children {
  children: ReactNode;
}

interface RecordAddress {
  appName: string;
  areaName: string;
  entityName: string;
  recordId: string;
}

export class ModelDrivenApp {
  constructor(manifest: ManifestDefinition);
  readonly locale: string;
  readonly _data: object;
  getEntity(logicalName: string): EntityDefinition;
  getRelated(logicalName: string): string[];
  getFormsConfig(): object;
  recordUrl(address: RecordAddress): string;
}

export function EAVApp(props: Children & { model: ModelDrivenApp; baseUrl: string }): JSX.Element;
export function UserProvider(props: Children & { authorize: boolean }): JSX.Element;
export function RootLayout(props: Children): JSX.Element;
export function FormLayout(props: Children & { title?: string }): JSX.Element;
export function RouterTabProvider(props: Children): JSX.Element;

export function useModelDrivenApp(): ModelDrivenApp;
export function useAppInfo(): {
  title?: string;
  currentAppName: string;
  currentAreaName: string;
  currentEntityName: string;
  currentRecordId: string;
};

type Ribbon = Record<string, unknown>;

export function useDefaultMainRibbonItems(
  ribbon: Ribbon | undefined,
  push: NextRouter['push'],
): void;

export function ModelDrivenBodyViewer(props: {
  recordRouteGenerator: (record: { id: string; entityName?: string }) => string;
  entityName: string;
  entity: EntityDefinition;
  viewName: string;
  locale: string;
}): JSX.Element;

export interface FormState {
  isLoading: boolean;
  record: IRecord;
  onChangeCallback: (record: IRecord) => void;
  extraErrors: object;
  mutate: () => void;
}

export const FormDataContext: Context<FormState>;

export function useFormChangeHandler(
  entity: EntityDefinition,
  recordId?: string,
  initialValues?: Record<string, unknown>,
): FormState;

export function ModelDrivenEntityViewer(props: {
  related: string[];
  onChange: FormState['onChangeCallback'];
  record: IRecord;
  formName: string;
  entityName: string;
  entity: EntityDefinition;
  locale: string;
  extraErrors: object;
}): JSX.Element;

export function RegisterFeature(name: string, feature: unknown): void;

interface RibbonButton {
  key: string;
  text?: string;
  /** The text on a card. */
  title?: string;
  disabled?: boolean;
  onClick?: () => void;
}

export function useRibbon(): {
  registerButton: (button: RibbonButton, dependencies: unknown[]) => void;
  /** Whether something on the page is not saved. */
  canSave: boolean;
  events: {
    emit: (name: 'onSave') => void;
    on: (name: 'saveComplete', listener: () => void) => void;
    off: (name: 'saveComplete', listener: () => void) => void;
  };
};
interface Selection {
  getSelection: () => Array<{ id: string; name?: string }>;
}

export function useSelectionContext(): { selectionDetails: string; selection: Selection };

export interface GridViewerProps {
  entity: EntityDefinition;
  entityName: string;
  viewName: string;
  locale: string;
  recordRouteGenerator: (record: IRecord) => string;
}

export function ModelDrivenGridViewer(
  props: GridViewerProps & {
    commands?: (list: { selection: Selection }) => RibbonButton[];
    onHeaderRender?: (header?: { column: { name: string } }) => JSX.Element;
    onBuildFetchQuery?: <T>(query: T) => T;
  },
): JSX.Element;
export function useProgressBarContext(): {
  showIndeterminateProgressIndicator: () => void;
  hideProgressBar: () => void;
};
export function useModelDrivenViewContext(): { mutate: () => void };
export function useMessageContext(): {
  addMessage: (key: string, draw: () => JSX.Element) => void;
  removeMessage: (key: string) => void;
};
export function useFormChangeHandlerProvider(): { mutate: () => void };

export function SimpleDialog(
  props: Children & {
    title: string;
    hideDialog: boolean;
    toggleHideDialog: () => void;
    primaryButton: { children: string; disabled?: boolean; onClick: () => void };
  },
): JSX.Element;

export function RegistereRibbonButton(
  name: string,
  draw: (settings: { key: string }) => ReactNode,
): void;
export function RegisterWorkflowRibbonButton(
  name: string,
  settings: { workflow: string; title: string; text: string },
): void;
export function RegistereView(name: string, view: ComponentType<never>): void;
export function RegistereControl(name: string, control: ComponentType<never>): void;
