import type { ReactNode } from 'react';
import { webLightTheme } from '@fluentui/react-components';
import { referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';
import { FluentRoot } from '@eavfw/ui-fluent';

export { fluentKit as kit } from '@eavfw/ui-fluent';

const theme = { ...webLightTheme, ...referencePageTheme };
const topBarTheme = { ...webLightTheme, ...referenceTopBarTheme };

/** With the themes a typical app registers. */
export function Root({ children }: { children: ReactNode }) {
  return (
    <FluentRoot theme={theme} topBarTheme={topBarTheme}>
      {children}
    </FluentRoot>
  );
}
