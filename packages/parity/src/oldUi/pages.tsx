import {
  FormDataContext,
  ModelDrivenBodyViewer,
  ModelDrivenEntityViewer,
  RouterTabProvider,
  useAppInfo,
  useDefaultMainRibbonItems,
  useFormChangeHandler,
  useModelDrivenApp,
} from '@eavfw/apps';
import type { EntityDefinition } from '@eavfw/manifest';
import { useRouter } from 'next/router';

/** The record pages and list pages of an app made from the template. */

function useEntity(): EntityDefinition {
  const { query } = useRouter();
  return useModelDrivenApp().getEntity(String(query.entityName));
}

export function ListPage() {
  const { query, push } = useRouter();
  const app = useModelDrivenApp();
  const { currentAppName, currentAreaName } = useAppInfo();
  const entity = useEntity();
  const viewName = query.view ? String(query.view) : Object.keys(entity.views ?? {})[0];
  useDefaultMainRibbonItems(entity.views?.[viewName]?.ribbon, push);
  return (
    <ModelDrivenBodyViewer
      recordRouteGenerator={(record) =>
        app.recordUrl({
          appName: currentAppName,
          areaName: currentAreaName,
          entityName: record.entityName ?? entity.logicalName,
          recordId: record.id,
        })
      }
      entityName={entity.logicalName}
      entity={entity}
      viewName={viewName}
      locale={app.locale}
    />
  );
}

interface RecordViewerProps {
  entity: EntityDefinition;
  form: ReturnType<typeof useFormChangeHandler>;
}

function RecordViewer({ entity, form }: RecordViewerProps) {
  const { query, push } = useRouter();
  const app = useModelDrivenApp();
  const formName = String(query.formname);
  const ribbon = { ...entity.forms?.[formName]?.ribbon, delete: { visible: false } };
  useDefaultMainRibbonItems(ribbon, push);
  if (form.isLoading) return <div>loading</div>;
  return (
    <FormDataContext.Provider value={form}>
      <RouterTabProvider>
        <ModelDrivenEntityViewer
          related={app.getRelated(entity.logicalName)}
          onChange={form.onChangeCallback}
          record={form.record}
          formName={formName}
          entityName={entity.logicalName}
          {...app.getFormsConfig()}
          entity={entity}
          locale={app.locale}
          extraErrors={form.extraErrors}
        />
      </RouterTabProvider>
    </FormDataContext.Provider>
  );
}

export function NewRecordPage() {
  const { query } = useRouter();
  const entity = useEntity();
  const names = Object.values(entity.attributes).map(({ logicalName }) => logicalName);
  const values = Object.fromEntries(Object.entries(query).filter(([name]) => names.includes(name)));
  return <RecordViewer entity={entity} form={useFormChangeHandler(entity, undefined, values)} />;
}

export function RecordPage() {
  const { query } = useRouter();
  const entity = useEntity();
  return (
    <RecordViewer entity={entity} form={useFormChangeHandler(entity, String(query.recordId))} />
  );
}
