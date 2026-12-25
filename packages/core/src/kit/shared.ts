import type { ComponentType, CSSProperties } from 'react';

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

/** Names in the manifest pass through. See `useIcon` for how a kit finds the drawing. */
export type IconName = KnownIcon | (string & {});

/** An icon the app has drawn. About 16 pixels, in the colour of the text around it. */
export type IconDrawing = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;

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
