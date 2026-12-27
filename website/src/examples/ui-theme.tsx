import type { ReactNode } from 'react';
import { createLightTheme, webLightTheme } from '@fluentui/react-components';
import type { BrandVariants, Theme } from '@fluentui/react-components';
import { FluentRoot } from '@eavfw/ui-fluent';

/** Sixteen shades of your colour, from dark to light. */
const brand: BrandVariants = {
  10: '#03131f',
  20: '#062033',
  30: '#082c47',
  40: '#0a395c',
  50: '#0c4671',
  60: '#0e5487',
  70: '#11629d',
  80: '#1370b4',
  90: '#2f81c1',
  100: '#4a92cc',
  110: '#65a3d6',
  120: '#7fb4df',
  130: '#99c5e8',
  140: '#b4d5f0',
  150: '#cee5f7',
  160: '#e9f4fd',
};

const theme = createLightTheme(brand);

/** The bar at the top, and the navigation. */
const topBarTheme: Theme = {
  ...webLightTheme,
  colorNeutralBackground1: brand[40],
  colorNeutralForeground1: 'white',
  colorNeutralForeground2: 'white',
  colorNeutralForeground3: 'white',
};

export const Root = ({ children }: { children: ReactNode }) => (
  <FluentRoot theme={theme} topBarTheme={topBarTheme}>
    {children}
  </FluentRoot>
);
