import type { ReactNode } from 'react';
import { isPlainClick } from '@eavfw/core/kit';

import { openAddress, toAddress } from './address';
import type { View } from './address';

export interface ViewLinkProps {
  view: View;
  isCurrent: boolean;
  children: ReactNode;
}

/** Every choice is a link, so it can be copied or opened in a new tab. */
export function ViewLink({ view, isCurrent, children }: ViewLinkProps) {
  const address = toAddress(view);
  return (
    <a
      href={address}
      aria-current={isCurrent || undefined}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        openAddress(address);
      }}
    >
      {children}
    </a>
  );
}
