import type { ComponentType, ReactNode } from 'react';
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
export function useAppInfo(): { title?: string; currentAppName: string; currentAreaName: string };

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
}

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
export function RegistereControl(name: string, control: ComponentType): void;
