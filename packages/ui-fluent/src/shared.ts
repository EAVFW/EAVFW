import { createContext, useLayoutEffect } from 'react';
import type { MouseEvent } from 'react';
import { makeStyles, tokens } from '@fluentui/react-components';
import type { Theme } from '@fluentui/react-components';
import { isPlainClick } from '@eavfw/core/kit';

import { metrics } from './metrics';

/** Undefined takes the theme from the nearest provider. */
export const ThemesContext = createContext<{ page?: Theme; topBar?: Theme }>({});

/** A command bar or picker is a card of its own on the page, but not inside a card. */
export const IsInToolbarContext = createContext(false);

export const useSharedStyles = makeStyles({
  card: {
    boxSizing: 'border-box',
    padding: `${metrics.cardPaddingBlock} ${metrics.cardPaddingInline}`,
    border: `1px solid ${tokens.colorTransparentStroke}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: metrics.cardShadow,
  },
  /** Read aloud but not drawn. */
  hidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
  cutText: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  /** For a theme provider that must not be a box of its own. */
  noBox: { display: 'contents' },
  plainRow: { display: 'flex', alignItems: 'center' },
  plainButton: {
    margin: 0,
    padding: 0,
    border: 'none',
    backgroundColor: 'transparent',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'start',
    cursor: 'pointer',
  },
});

/** Follow a link inside the app, unless the user asked for a new tab. */
export const followLink = (go: () => void) => (event: MouseEvent) => {
  if (!isPlainClick(event)) return;
  event.preventDefault();
  go();
};

/**
 * Gives focus back to what had it. Belongs inside what opens: there it runs before the focus
 * moves in, and again when the content goes away.
 */
export function FocusReturn(): null {
  useLayoutEffect(() => {
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);
  return null;
}
