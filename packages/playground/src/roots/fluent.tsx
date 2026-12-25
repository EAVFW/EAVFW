import type { ReactNode } from 'react';
import { createLightTheme, webLightTheme } from '@fluentui/react-components';
import type { BrandVariants } from '@fluentui/react-components';
import { FluentRoot } from '@eavfw/ui-fluent';

/** From dark to light, as Fluent wants them. */
const SHADES = [8, 11, 14, 17, 20, 23, 26, 29, 33, 38, 44, 51, 60, 70, 81, 91];
const brand = Object.fromEntries(
  SHADES.map((light, index) => [(index + 1) * 10, `hsl(${163} 60% ${light}%)`]),
) as unknown as BrandVariants;

const theme = createLightTheme(brand);
const topBarTheme = {
  ...webLightTheme,
  colorNeutralBackground1: brand[80],
  colorNeutralForeground1: 'white',
  colorNeutralForeground2: 'white',
  colorNeutralForeground3: 'white',
  colorBrandForegroundLink: 'white',
  colorBrandForegroundLinkHover: 'white',
};

export function Root({ children }: { children: ReactNode }) {
  return (
    <FluentRoot theme={theme} topBarTheme={topBarTheme}>
      {children}
    </FluentRoot>
  );
}
