import { useSyncExternalStore } from 'react';

import type { LayoutSize } from '../kit';

const NARROW = '(max-width: 768px)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const getSize = (): LayoutSize => (window.matchMedia(NARROW).matches ? 'narrow' : 'wide');

const getServerSize = (): LayoutSize => 'wide';

export const useLayoutSize = (): LayoutSize =>
  useSyncExternalStore(subscribe, getSize, getServerSize);
