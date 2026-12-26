import type { Theme } from '@eavfw/showcase/app';

/** What a page sends the frame. Everything but the manifest can be left out. */
export interface Show {
  type: 'eavfw:show';
  manifest: unknown;
  /** `fluent`, `shadcn`, `html`, or `own` for the board this package draws itself. */
  kit?: string;
  theme?: Theme;
  /** Where to go in the app, e.g. `#/deal/deal-1`. Without it the app stays where it is. */
  address?: string;
  /** Records by collection name, instead of invented ones. */
  records?: Record<string, object[]>;
  /** Begins with new records. Without it, what has been written in the app is kept. */
  isNew?: boolean;
}

/** Changes the colours, and leaves the app and what is typed in it alone. */
export interface ChangeTheme {
  type: 'eavfw:theme';
  theme: Theme;
}

const isMessage = (data: unknown, type: string): boolean =>
  typeof data === 'object' && data !== null && 'type' in data && data.type === type;

export const isShow = (data: unknown): data is Show => isMessage(data, 'eavfw:show');

export const isChangeTheme = (data: unknown): data is ChangeTheme => isMessage(data, 'eavfw:theme');

/** Tells the page around that the frame is ready, what is wrong, or that it is shown. */
export function tell(
  message: { type: 'eavfw:ready' | 'eavfw:shown' } | { type: 'eavfw:error'; message: string },
): void {
  if (window.parent !== window) window.parent.postMessage(message, window.location.origin);
}
