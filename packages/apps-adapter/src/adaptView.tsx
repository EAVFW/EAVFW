import type { ComponentType } from 'react';
import { useAppInfo, useNavigation } from '@eavfw/core';
import type { ListViewProps } from '@eavfw/core';
import type { IRecord } from '@eavfw/manifest';

import { OldContexts } from './OldContexts';

/** For the `type` or `control` of a view. The first one was given no rows and fetches its own. */
export const adaptView = (Old: ComponentType<Record<string, unknown>>) =>
  function AdaptedView({ list, settings }: ListViewProps) {
    const { locale } = useAppInfo();
    const { recordUrl } = useNavigation();
    const { entity, viewName, records } = list;
    const getUrl = ({ id }: IRecord) => recordUrl(entity.logicalName, id);
    return (
      <OldContexts>
        <Old
          view={settings}
          entity={entity}
          entityName={entity.logicalName}
          viewName={viewName ?? undefined}
          locale={locale}
          recordRouteGenerator={getUrl}
          items={records}
        />
      </OldContexts>
    );
  };
