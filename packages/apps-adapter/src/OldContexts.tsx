import type { PropsWithChildren } from 'react';

import { OldFormContexts } from './OldFormContexts';
import { OldInfoContexts } from './OldInfoContexts';
import { OldListContexts } from './OldListContexts';
import { OldNoticeContexts } from './OldNoticeContexts';
import { OldRibbonContext } from './OldRibbonContext';

/** Everything a component written for `@eavfw/apps` asks for with a hook. */
export const OldContexts = ({ children }: PropsWithChildren) => (
  <OldInfoContexts>
    <OldListContexts>
      <OldFormContexts>
        <OldNoticeContexts>
          <OldRibbonContext>{children}</OldRibbonContext>
        </OldNoticeContexts>
      </OldFormContexts>
    </OldListContexts>
  </OldInfoContexts>
);
