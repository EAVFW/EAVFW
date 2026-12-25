import type { Theme } from '@eavfw/showcase/app';

/** What a page sends the frame. Everything but the manifest can be left out. */
export interface Show {
  type: 'eavfw:show';
  manifest: unknown;
  /** `fluent`, `shadcn`, `html`, or `own` for the board this package draws itself. */
  kit?: string;
  theme?: Theme;
  /** Where in the app, e.g. `#/deal/deal-1`. Goes there when it is another one than last time. */
  address?: string;
  /** Records by collection name, instead of invented ones. */
  records?: Record<string, object[]>;
}

export const isShow = (data: unknown): data is Show =>
  typeof data === 'object' && data !== null && 'type' in data && data.type === 'eavfw:show';

/** Tells the page around that the frame is ready, what is wrong, or that it is shown. */
export function tell(
  message: { type: 'eavfw:ready' | 'eavfw:shown' } | { type: 'eavfw:error'; message: string },
): void {
  if (window.parent !== window) window.parent.postMessage(message, window.location.origin);
}
