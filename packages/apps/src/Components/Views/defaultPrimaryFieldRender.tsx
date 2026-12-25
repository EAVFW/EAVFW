import React from 'react';

import { IColumn } from '@fluentui/react';

import Link from 'next/link';

import { IRecord, isAttributeLookup } from '@eavfw/manifest';

import { ModelDrivenApp } from '../../ModelDrivenApp';
import { useModelDrivenApp } from '../../useModelDrivenApp';
import { DefaultPrimaryFieldRenderProps } from './gridViewerTypes';

/**
 * Traverses a record path (e.g., "lookup/attribute") to resolve
 * nested lookup values across entity relationships.
 */
export const traverseRecordPath = (app: ModelDrivenApp, column: IColumn, initialItem: IRecord) => {
  const parts = column.key.split('/');
  let currentItem = initialItem as IRecord;
  let navattributes = app.getEntity(currentItem['$type'] as string).attributes;
  let value = null as unknown;
  while (parts.length) {
    const nav = parts.shift()!;
    const attribute = navattributes[nav];
    if (isAttributeLookup(attribute)) {
      currentItem = currentItem[attribute.logicalName.slice(0, -2)] as IRecord;

      if (parts.length === 0)
        return [
          currentItem,
          currentItem[attribute.type.foreignKey?.principalNameColumn?.toLowerCase()!],
          attribute,
        ];

      navattributes = app.getEntityFromKey(attribute.type.referenceType).attributes;
    } else {
      value = currentItem[attribute.logicalName];
      return [currentItem, value, attribute];
    }
  }
  return [currentItem, value];
};

/**
 * Default renderer for primary field columns, showing a link to the record.
 */
export const DefaultPrimaryFieldRender = ({
  recordRouteGenerator,
  item,
  column,
}: DefaultPrimaryFieldRenderProps) => {
  if (column.key.indexOf('/') !== -1) {
    const app = useModelDrivenApp();
    const [subitem, value] = traverseRecordPath(app, column, item) as [IRecord, unknown];

    return (
      <Link legacyBehavior={true} href={recordRouteGenerator(subitem)}>
        <a>{value as React.ReactNode}</a>
      </Link>
    );
  }
  const value = (item[column?.fieldName!] as React.ReactNode) ?? '<ingen navn>';
  return (
    <Link legacyBehavior={true} href={recordRouteGenerator(item)}>
      <a>{value}</a>
    </Link>
  );
};
