import type { ReactNode } from 'react';
import { useNavigation } from '@eavfw/core';
import { followLink } from '@eavfw/core/kit';

interface LinkProps {
  href: string;
  children: ReactNode;
}

/** A link inside the app. Ctrl and a click still opens a new tab. */
export function Link({ href, children }: LinkProps) {
  const { navigate } = useNavigation();
  return (
    <a href={href} onClick={followLink(() => navigate(href))}>
      {children}
    </a>
  );
}
