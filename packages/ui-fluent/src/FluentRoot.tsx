import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { FluentProvider, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { Theme } from '@fluentui/react-components';

import { useFonts } from './fonts';
import { metrics } from './metrics';
import { ThemesContext } from './shared';

/** A Fluent theme, with what the kit reads besides. Fluent makes a CSS variable of each. */
export interface KitTheme extends Theme {
  /** Links in lists and texts. `#0078d4` when left out, which is hard to read on a dark theme. */
  linkColour?: string;
}

export interface FluentRootProps {
  theme: KitTheme;
  /** Top bar and navigation. Falls back to `theme`. */
  topBarTheme?: Theme;
  /** Fill the parent instead of the window. */
  isContained?: boolean;
  children: ReactNode;
}

const useStyles = makeStyles({
  look: {
    fontSize: metrics.baseFontSize,
    lineHeight: 'normal',
    // Links and pictures from the app itself; the kit's own have a class.
    '& a:not([class])': { color: metrics.linkColour, textDecorationLine: 'none' },
    '& img:not([class])': { maxWidth: '100%', maxHeight: '100%' },
  },
  box: { overflow: 'auto', backgroundColor: tokens.colorNeutralBackground1 },
  window: { position: 'fixed', inset: 0 },
  contained: { position: 'relative', height: '100%' },
});

/** Goes around everything the kit draws, and holds the app's look. */
export function FluentRoot({ theme, topBarTheme, isContained, children }: FluentRootProps) {
  useFonts();
  const styles = useStyles();
  const themes = useMemo(
    () => ({ page: theme, topBar: topBarTheme ?? theme }),
    [theme, topBarTheme],
  );
  return (
    <ThemesContext.Provider value={themes}>
      <FluentProvider
        theme={theme}
        applyStylesToPortals
        className={styles.look}
        // Fluent copies the class to dialogs and menus, but not the style.
        style={{ display: 'contents' }}
      >
        <div className={mergeClasses(styles.box, isContained ? styles.contained : styles.window)}>
          {children}
        </div>
      </FluentProvider>
    </ThemesContext.Provider>
  );
}
