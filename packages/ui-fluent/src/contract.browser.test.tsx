import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import { referencePageTheme } from '@eavfw/kit-contract';
import { describeKit } from '@eavfw/kit-contract/describeKit';

import { fluentKit } from '.';

const theme = { ...webLightTheme, ...referencePageTheme };

function Root({ children }: { children: ReactNode }) {
  return <FluentProvider theme={theme}>{children}</FluentProvider>;
}

describeKit({ kit: fluentKit, Root });
