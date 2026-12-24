import { IIconProps } from '@fluentui/react';

export type RibbonButtonProps = {
  key: string;
  visible?: boolean | string;
  workflow?: Record<string, unknown>;
  text?: string;
  title?: string;
  iconProps?: IIconProps;
};
