import type { ComponentType, ReactNode } from 'react';

import { notBuilt } from '../notBuilt';

export interface AppFrameProps {
  children: ReactNode;
}

/** Top bar, navigation and commands around the pages. Mounted once; pages use `usePageContent`. */
export const AppFrame: ComponentType<AppFrameProps> = notBuilt('AppFrame');
