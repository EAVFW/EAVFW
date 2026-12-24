import { useSyncExternalStore } from 'react';
import type { KitPart } from '@eavfw/core/kit';
import { fixtures } from '@eavfw/kit-contract';

import { KITS } from './kits';
import type { Theme } from './kits';

export type Width = 'fit' | 'desktop' | 'mobile';

/** Everything that is chosen. It lives in the address, so a view is a link. */
export interface View {
  part: KitPart;
  fixture: string;
  kits: string[];
  width: Width;
  theme: Theme;
}

const WIDTHS: Width[] = ['fit', 'desktop', 'mobile'];

/** Falls back to something that exists, so an old link still opens. */
export function readView(search: string): View {
  const params = new URLSearchParams(search);
  const parts = Object.keys(fixtures) as KitPart[];
  const part = parts.find((name) => name === params.get('part')) ?? parts[0];
  const names = fixtures[part].map((fixture) => fixture.name);
  const chosen = (params.get('kits') ?? 'fluent,shadcn').split(',');
  const kits = KITS.map((kit) => kit.key).filter((key) => chosen.includes(key));
  return {
    part,
    fixture: names.find((name) => name === params.get('fixture')) ?? names[0],
    kits: kits.length > 0 ? kits : [KITS[0].key],
    width: WIDTHS.find((width) => width === params.get('width')) ?? 'fit',
    theme: params.get('theme') === 'dark' ? 'dark' : 'light',
  };
}

export const toAddress = (view: View): string =>
  `?${new URLSearchParams({ ...view, kits: view.kits.join(',') })}`;

const APP = 'app';

/** A whole app in one kit, in a window of its own. */
export const toAppAddress = (view: View): string => `./frame.html${toAddress(view)}&${APP}=1#/book`;

export const isAppAddress = (search: string): boolean => new URLSearchParams(search).has(APP);

export function openAddress(address: string): void {
  window.history.pushState(null, '', address);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

export const useView = (): View =>
  readView(useSyncExternalStore(subscribe, () => window.location.search));
