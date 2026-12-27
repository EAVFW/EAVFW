import type { ReactNode } from 'react';
import { webLightTheme } from '@fluentui/react-components';

import { FluentRoot } from './FluentRoot';
import type { KitTheme } from './FluentRoot';

/** The root for tests, with the look of an app. */
export function makeTestRoot(page: Partial<KitTheme>, topBar: Partial<KitTheme> = {}) {
  const theme = { ...webLightTheme, ...page };
  const topBarTheme = { ...webLightTheme, ...topBar };
  return function TestRoot({ children }: { children: ReactNode }) {
    return (
      <FluentRoot theme={theme} topBarTheme={topBarTheme}>
        {children}
      </FluentRoot>
    );
  };
}
