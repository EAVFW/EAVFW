import type { CSSProperties } from 'react';

/** Icons every kit must be able to draw. */
export type KnownIcon =
  | 'add'
  | 'save'
  | 'saveAndClose'
  | 'delete'
  | 'back'
  | 'close'
  | 'filter'
  | 'entity'
  | 'run'
  | 'attach';

/** Manifest icon names pass through. A kit draws nothing for a name outside its `iconNames`. */
export type IconName = KnownIcon | (string & {});

/** Decided by core from the window, so a kit can be shown narrow in a wide window. */
export type LayoutSize = 'wide' | 'narrow';

/**
 * Value of `data-region` on the outermost element of a part.
 * The only markup the shared tests rely on besides roles and names.
 */
export type KitRegion =
  | 'topbar'
  | 'navigation'
  | 'commands'
  | 'messages'
  | 'progress'
  | 'header'
  | 'content'
  | 'toasts'
  | 'section';

/** CSS written in the manifest, for the outermost element of a part. */
export type ManifestCss = CSSProperties;

export interface NavigateProps {
  onNavigate: (href: string) => void;
}
