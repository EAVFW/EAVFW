import { IIconProps } from '@fluentui/react';

export type RibbonButtonProps = {
  key: string;
  visible?: boolean | string;
  /** The name of a workflow on the server, or what the button does in the form. */
  workflow?: string | { actions: Record<string, unknown> };
  text?: string;
  title?: string;
  iconProps?: IIconProps;
};
