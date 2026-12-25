import DOMPurify from 'dompurify';
import { useMemo, useSyncExternalStore } from 'react';

import { useEav } from '../EavProvider';

const neverChanges = () => () => undefined;

/**
 * The only way HTML from the manifest or the server gets on the page. Cleaned first, and drawn in
 * the browser only, because the cleaner needs one.
 */
export function HtmlBlock({ html }: { html: string }) {
  const { kit } = useEav();
  const isInBrowser = useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
  const clean = useMemo(() => (isInBrowser ? DOMPurify.sanitize(html) : ''), [html, isInBrowser]);
  return clean ? <kit.HtmlContent html={clean} /> : null;
}
