import type { ReactNode } from 'react';
import { webLightTheme } from '@fluentui/react-components';
import type { Theme } from '@fluentui/react-components';

import { FluentRoot } from './FluentRoot';

/** The root for tests, with the look of an app. */
export function makeTestRoot(page: Partial<Theme>, topBar: Partial<Theme>) {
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
